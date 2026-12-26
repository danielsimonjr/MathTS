# fftGpuDispatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/index.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/index.ts)

**Surfaces:** functions export

**Usage**

```ts
function fftGpuDispatch(real: Float64Array<ArrayBufferLike>, imag: Float64Array<ArrayBufferLike>, inverse?: boolean | undefined, options?: GpuFftOptions | undefined): Promise<import("@danielsimonjr/mathts-gpu/intern...;
```

**See Also:** [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) · [`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md)
<!-- END GENERATED -->

Run an in-place-form FFT of real and imaginary parts on the GPU, returning both parts, or `null` to fall back.

## Details

- Gates: `real` and `imag` must have the same length; that length must be a power of two of at least 262,144 (`FFT_GPU_MIN_ELEMENTS`); and the GPU tier must be opted in (the global [`enableGpu`](<../../../gpu/(root)/d-i/enableGpu.md>) flag or the per-call `gpu` option). Every failed gate returns `null` — the call never rejects.
- `inverse = true` runs the inverse transform. The result is `{ real, imag }` as `Float64Array`s that hold f32-precision values widened to f64; the f32 error stays around 4e-7 relative to the spectrum peak through 20 stages.
- The kernel is an iterative radix-2 Stockham FFT. Non-power-of-two lengths are declined here so the exact CPU path (the compiled chirp-z of [`fft`](../../factories/d-h/fft.md)) handles them.
- The cheap gates run outside the process-wide GPU serialization queue, so a small CPU-only transform never waits behind an in-flight GPU dispatch.
- Per-stage uniform buffers are cached per `(n, inverse)`; long transforms of the same length (a spectrogram, a filter bank) reuse them. [`resetGpuFft`](resetGpuFft.md) drops the caches.
- Device buffers come from a pool; a device-loss event invalidates the cache, and the next call rebuilds it rather than returning poisoned buffers.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await fftGpuDispatch(real, imag, false, { gpu: true });
// null, or { real, imag } with the transform's two parts.
```

## See Also

[`resetGpuFft`](resetGpuFft.md) clears the shader and uniform caches, and [`fft`](../../factories/d-h/fft.md) is the exact CPU transform with chirp-z for non-power-of-two lengths.
