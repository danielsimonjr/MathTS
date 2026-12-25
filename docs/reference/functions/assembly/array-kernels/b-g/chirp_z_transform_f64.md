# chirp_z_transform_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/array-kernels/signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/array-kernels/signal.ts)

**Surfaces:** package root

**Usage**

```ts
chirp_z_transform_f64(samples: Float64Array, m: i32, phiStartRe: f64, phiStartIm: f64, phiStepRe: f64, phiStepIm: f64): Float64Array
```

**See Also:** [`apply_window_f64`](../a/apply_window_f64.md) · [`bartlett_psd_f64`](bartlett_psd_f64.md) · [`goertzel_f64`](goertzel_f64.md) · [`welch_psd_f64`](../l-w/welch_psd_f64.md)
<!-- END GENERATED -->

Chirp-Z transform (Bluestein's algorithm).

## Details

- `chirp_z_transform_f64(samples, m, phiStartRe, phiStartIm, phiStepRe, phiStepIm)` evaluates the generalized DFT `X_k = sum_n x_n * A^(-n) * W^(n*k)` at `m` points, with `A = phiStartRe + phiStartIm*i`, `W = phiStepRe + phiStepIm*i`, and returns the interleaved `[re0, im0, re1, im1, ...]` result of length `2*m`.
- The algorithm pads both factors to `L = nextPow2(n + m - 1)`, transforms, multiplies pointwise, and transforms back; a non-positive `m` or `n`, or `n + m - 1` above `2^29`, returns the empty array.
- With `A = 1` and `W = exp(-2πi/m)` for `m = n` the transform is the plain DFT.

## Examples

### Basic Examples

```ts
const w = Math.cos((-2 * Math.PI) / 3);
const out = chirp_z_transform_f64(
  new Float64Array([1, 2, 3]),
  3,
  1,
  0,
  w,
  Math.sin((-2 * Math.PI) / 3)
);
Array.from(out.map((x) => Math.round(x * 1e10) / 1e10)); // => [6, 0, -1.5, 0.8660254038, -1.5, -0.8660254038]
```

## See Also

[welch_psd_f64](../l-w/welch_psd_f64.md) uses the fixed radix-2 grid, and [goertzel_f64](goertzel_f64.md) evaluates one bin.
