# designLowpassFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designLowpassFIR(opts: FirResponseOptions): number[]
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassFIR`](designHighpassFIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Lowpass FIR filter by the MATLAB one-call design.

## Details

- `designLowpassFIR(opts)` designs the FIR lowpass with the MATLAB `Name = Value` options.
- With `cutoffFrequency` the window method makes a filter of `filterOrder` (default 50) taps, which gives `filterOrder + 1` coefficients.
- With `passbandFrequency` and `stopbandFrequency` the filter is equiripple; without `filterOrder` it has the smallest order that meets `passbandRipple` and `stopbandAttenuation`.
- An option that the design does not use throws.

## Examples

### Basic Examples

```ts
designLowpassFIR({ cutoffFrequency: 0.4, filterOrder: 30 }).length; // => 31
```

## See Also

[`designHighpassFIR`](designHighpassFIR.md) and the band designs share the option table.
