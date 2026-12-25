# designLowpassIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designLowpassIIR(opts: IirResponseOptions): DigitalFilter
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Lowpass IIR filter by the MATLAB one-call design.

## Details

- `designLowpassIIR(opts)` designs the IIR lowpass, returned as a `DigitalFilter`.
- With `filterOrder`, each method takes its own frequency: `'butter'` takes `halfPowerFrequency`, `'cheby1'` and `'ellip'` the `passbandFrequency`, `'cheby2'` the `stopbandFrequency`.
- Without `filterOrder`, the filter has the smallest order that meets `passbandRipple` at `passbandFrequency` and `stopbandAttenuation` at `stopbandFrequency`.
- An option that the design does not use throws.

## Examples

### Basic Examples

```ts
designLowpassIIR({ filterOrder: 6, halfPowerFrequency: 0.4 }).filterOrder; // => 6
```

## See Also

[`designHighpassIIR`](designHighpassIIR.md) and the band designs share the option table.
