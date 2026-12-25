# designBandstopFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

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

```ts
designBandstopFIR({ cutoffFrequency: [0.2, 0.4] }).length; // => 51
```

## See Also

[`designBandpassFIR`](designBandpassFIR.md) keeps the band instead.
