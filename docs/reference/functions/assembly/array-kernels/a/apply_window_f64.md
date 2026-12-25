# apply_window_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/signal.ts)

**Surfaces:** package root

**Usage**

```ts
apply_window_f64(samples: Float64Array, windowType: i32): i32
```

**See Also:** [`bartlett_psd_f64`](../b-g/bartlett_psd_f64.md) · [`chirp_z_transform_f64`](../b-g/chirp_z_transform_f64.md) · [`goertzel_f64`](../b-g/goertzel_f64.md) · [`welch_psd_f64`](../l-w/welch_psd_f64.md)
<!-- END GENERATED -->

Applies a spectral window to a sample buffer, in place.

## Details

- `apply_window_f64(samples, windowType)` multiplies every sample by the window with the type code `0` = Hann, `1` = Hamming, `2` = Blackman, `3` = rectangular. The rectangular window is a no-op, and other codes above `3` also leave the buffer unchanged.
- The Hann, Hamming and Blackman forms read `n - 1` in the denominator, so the first and last samples go to zero for the first two and to `1` for the third... the shapes are the periodic forms of the spectral-estimation convention.
- The call returns `0` on success and `-1` for an empty buffer.

## Examples

### Basic Examples

```ts
const w = new Float64Array([1, 1, 1, 1, 1, 1, 1, 1]);
apply_window_f64(w, 0);
Array.from(w.map((x) => Math.round(x * 1e9) / 1e9)); // => [0, 0.188255099, 0.611260467, 0.950484434, 0.950484434, 0.611260467, 0.188255099, 0]
```

## See Also

[welch_psd_f64](../l-w/welch_psd_f64.md) and [bartlett_psd_f64](../b-g/bartlett_psd_f64.md) window frames inside the PSD estimators.
