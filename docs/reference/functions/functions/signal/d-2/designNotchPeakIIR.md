# designNotchPeakIIR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filter-responses/response-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filter-responses/response-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
designNotchPeakIIR(opts: NotchPeakOptions): DigitalFilter
```

**See Also:** [`designBandpassFIR`](../d-1/designBandpassFIR.md) · [`designBandpassIIR`](../d-1/designBandpassIIR.md) · [`designBandstopFIR`](../d-1/designBandstopFIR.md) · [`designBandstopIIR`](../d-1/designBandstopIIR.md) · [`designHighpassFIR`](../d-1/designHighpassFIR.md) · [`designHighpassIIR`](../d-1/designHighpassIIR.md) · [`designLowpassFIR`](../d-1/designLowpassFIR.md) · [`designLowpassIIR`](../d-1/designLowpassIIR.md)
<!-- END GENERATED -->

Notch or peak IIR filter of any even order.

## Details

- `designNotchPeakIIR(opts)` designs `{ response: 'notch' | 'peak' }` at the `centerFrequency` with the `qualityFactor`, matching MATLAB `designNotchPeakIIR`.
- The bandwidth is that at -3 dB of the Butterworth design; with a ripple it is the band edge that the ripple or the attenuation names.
- A filter of order 2 is that of `iirNotch` and `iirPeak`.

## Examples

### Basic Examples

```ts
designNotchPeakIIR({ centerFrequency: 0.4, qualityFactor: 5 }).filterOrder; // => 2
```

## See Also

[`iircomb`](../i-1/iircomb.md) designs a whole row of notches.
