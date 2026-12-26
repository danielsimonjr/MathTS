# designHighpassFIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designHighpassFIR(opts: FirResponseOptions): number[]
```

**See Also:** [`designBandpassFIR`](designBandpassFIR.md) · [`designBandpassIIR`](designBandpassIIR.md) · [`designBandstopFIR`](designBandstopFIR.md) · [`designBandstopIIR`](designBandstopIIR.md) · [`designHighpassIIR`](designHighpassIIR.md) · [`designLowpassFIR`](designLowpassFIR.md) · [`designLowpassIIR`](designLowpassIIR.md) · [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md)
<!-- END GENERATED -->

Highpass FIR filter by the MATLAB one-call design.

## Details

- `designHighpassFIR(opts)` designs the FIR highpass of the `cutoffFrequency` edge, with the window-method options of `designLowpassFIR`. Passing the Nyquist frequency requires an even `filterOrder`, which produces an odd number of taps.

## Examples

### Basic Examples

The alternating sum of taps gives the response at Nyquist. Its magnitude is one.

```ts
const taps = designHighpassFIR({ cutoffFrequency: 0.4 });
taps.length; // => 51
const nyquist = taps.reduce((sum, value, i) => sum + (-1) ** i * value, 0);
Math.abs(nyquist); // => 1
```

## See Also

[`designLowpassFIR`](designLowpassFIR.md) keeps the low band instead.
