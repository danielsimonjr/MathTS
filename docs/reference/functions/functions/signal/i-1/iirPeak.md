# iirPeak

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-response.ts)

**Surfaces:** functions export

**Usage**

```ts
iirPeak(w0: number, Q: number, opts: NotchPeakWidthOptions = {}): BiquadCoefficients
```

**See Also:** [`cont2discrete`](../c-2/cont2discrete.md) · [`iirNotch`](iirNotch.md) · [`impulseResponse`](../i-3/impulseResponse.md) · [`sos2tf`](../s-1/sos2tf.md) · [`ss2tf`](../s-2/ss2tf.md) · [`stepResponse`](../s-2/stepResponse.md) · [`tf2ss`](../t/tf2ss.md) · [`tf2zpk`](../t/tf2zpk.md)
<!-- END GENERATED -->

Second-order IIR peak (bandpass).

## Details

- `iirPeak(w0, Q, opts?)` has unity gain at `w0` and zero gain at DC and Nyquist, with `Q = w0 / bandwidth` (`scipy.signal.iirpeak`).

## Examples

### Basic Examples

```ts
iirPeak(0.5, 10).b; // => [0.0729596572682667, 0, -0.0729596572682667]
```

## See Also

[`iirNotch`](iirNotch.md) is the notch twin.
