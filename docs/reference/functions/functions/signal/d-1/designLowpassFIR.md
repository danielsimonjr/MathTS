# designLowpassFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filter-responses/response-designs.ts)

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
- The window method takes `cutoffFrequency` and produces `filterOrder + 1` taps. The default order is 50. Give the cutoff in Hz when supplying `sampleRate`, or as a fraction of Nyquist otherwise.
- With `passbandFrequency` and `stopbandFrequency` the default design is equiripple. Without `filterOrder` it has the smallest order that meets `passbandRipple` and `stopbandAttenuation`.
- An option that the design does not use throws.

## Examples

### Basic Examples

```ts
const taps = designLowpassFIR({ cutoffFrequency: 0.4, filterOrder: 30 });
taps.length; // => 31
taps.reduce((sum, value) => sum + value, 0); // => 1
```

## See Also

[`designHighpassFIR`](designHighpassFIR.md) and the band designs share the option table.
