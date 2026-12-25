# iirNotch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export

**Usage**

```ts
iirNotch(w0: number, Q: number, opts: NotchPeakWidthOptions = {}): BiquadCoefficients
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirPeak`](iirPeak.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Second-order IIR notch.

## Details

- `iirNotch(w0, Q, opts?)` places a zero at the normalized frequency `w0` with the quality factor `Q = w0 / bandwidth`, with unity gain at DC (`scipy.signal.iirnotch`).
- With `{ bandwidth: true }` the second argument is the bandwidth instead of `Q`.

## Examples

### Basic Examples

```ts
iirNotch(0.5, 10).a.length; // => 3
```

## See Also

[`iirPeak`](iirPeak.md) is the bandpass twin, and [`designNotchPeakIIR`](../d-2/designNotchPeakIIR.md) of any even order.
