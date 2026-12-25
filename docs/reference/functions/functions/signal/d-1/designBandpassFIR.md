# designBandpassFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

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

```ts
designBandpassFIR({ cutoffFrequency: [0.2, 0.4] }).length; // => 51
```

## See Also

[`designBandstopFIR`](designBandstopFIR.md) removes the band instead.
