# bartlett_psd_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/signal.ts)

**Surfaces:** package root

**Usage**

```ts
bartlett_psd_f64(samples: Float64Array, frameLength: i32): Float64Array
```

**See Also:** [`apply_window_f64`](../a/apply_window_f64.md) · [`chirp_z_transform_f64`](chirp_z_transform_f64.md) · [`goertzel_f64`](goertzel_f64.md) · [`welch_psd_f64`](../l-w/welch_psd_f64.md)
<!-- END GENERATED -->

Bartlett averaged power spectral density.

## Details

- `bartlett_psd_f64(samples, frameLength)` is `welch_psd_f64(samples, frameLength, 0, 3)`: non-overlapping frames under the rectangular window of the same estimator.
- The same input rules apply: a power-of-two `frameLength` of at least `2`, and at least one full frame; every other shape returns the empty array.

## Examples

### Basic Examples

```ts
const s = new Float64Array([1, 0, -1, 0, 1, 0, -1, 0]);
Array.from(bartlett_psd_f64(s, 8)); // => [0, 0, 4, 0, 0]
```

## See Also

[welch_psd_f64](../l-w/welch_psd_f64.md) generalizes it with overlap and a window choice.
