# designBandstopIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designBandstopIIR(opts: IirResponseOptions): DigitalFilter
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Bandstop IIR filter by the MATLAB one-call design.

## Details

- `designBandstopIIR(opts)` designs the IIR bandstop of the band edges, returned as a `DigitalFilter`; band designs need an even `filterOrder`.

## Examples

### Basic Examples

```ts
designBandstopIIR({ filterOrder: 4, halfPowerFrequency: [0.2, 0.4] }).filterOrder; // => 4
```

## See Also

[`designBandpassIIR`](designBandpassIIR.md) keeps the band instead.
