# welch_psd_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/signal.ts)

**Surfaces:** package root

**Usage**

```ts
welch_psd_f64(samples: Float64Array, frameLength: i32, overlap: i32, windowType: i32): Float64Array
```

**See Also:** [`apply_window_f64`](../a/apply_window_f64.md) · [`bartlett_psd_f64`](../b-g/bartlett_psd_f64.md) · [`chirp_z_transform_f64`](../b-g/chirp_z_transform_f64.md) · [`goertzel_f64`](../b-g/goertzel_f64.md)
<!-- END GENERATED -->

Welch averaged power spectral density.

## Details

- `welch_psd_f64(samples, frameLength, overlap, windowType)` windows each frame, transforms it with the radix-2 FFT of the file, accumulates `|X[k]|²` over the frames, and divides by `numFrames * frameLength * windowPower`; the one-sided form doubles every bin except DC and Nyquist.
- `frameLength` must be a power of two at least `2`, `overlap` must lie in `0 … frameLength-1`, and the buffer must hold at least one full frame; every other shape returns the empty array.
- The result holds `frameLength / 2 + 1` bins, and the window-type codes are `0` Hann, `1` Hamming, `2` Blackman, `3` rectangular.

## Examples

### Basic Examples

```ts
const s = new Float64Array([1, 0, -1, 0, 1, 0, -1, 0]);
Array.from(welch_psd_f64(s, 8, 4, 0)); // => [0.008682513933614494, 0.8246508193997186, 2.3333333333333335, 0.8246508193997186, 0.008682513933614494]
```

## See Also

[bartlett_psd_f64](../b-g/bartlett_psd_f64.md) is the non-overlapping form, and [apply_window_f64](../a/apply_window_f64.md) is the window pass.
