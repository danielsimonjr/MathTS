# goertzel_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/signal.ts)

**Surfaces:** package root

**Usage**

```ts
goertzel_f64(samples: Float64Array, targetFreq: f64, sampleRate: f64): f64
```

**See Also:** [`apply_window_f64`](../a/apply_window_f64.md) · [`bartlett_psd_f64`](bartlett_psd_f64.md) · [`chirp_z_transform_f64`](chirp_z_transform_f64.md) · [`welch_psd_f64`](../l-w/welch_psd_f64.md)
<!-- END GENERATED -->

Goertzel power of one DFT bin.

## Details

- `goertzel_f64(samples, targetFreq, sampleRate)` computes `|X[k]|²` for the single bin at `targetFreq`, where `k = targetFreq * n / sampleRate` and `n = samples.length`; the recursion runs one pass over the samples.
- An empty buffer or a non-positive `sampleRate` gives `NaN`, and the power at a frequency the signal holds shows up in the bin: an integer bin of a pure tone gives the sum-squared of the tone.

## Examples

### Basic Examples

```ts
const s = new Float64Array([1, 0, -1, 0, 1, 0, -1, 0]);
goertzel_f64(s, 2, 8); // => 16
```

## See Also

[welch_psd_f64](../l-w/welch_psd_f64.md) estimates the whole spectrum, and [chirp_z_transform_f64](chirp_z_transform_f64.md) evaluates arbitrary bins.
