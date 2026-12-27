# fft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-11.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-11.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
fft(Array)
fft(Matrix)
fft(Float64Array)
fft(Array, number)
fft(Array, Object)
fft(Matrix, number)
fft(Matrix, Object)
fft(Float64Array, number)
fft(Float64Array, Object)
fft(Array, number, number)
fft(Array, number, Object)
fft(Matrix, number, number)
fft(Matrix, number, Object)
fft(Float64Array, number, number)
fft(Float64Array, number, Object)
fft(Array, number, number, string)
fft(Matrix, number, number, string)
fft(Float64Array, number, number, string)
```

**See Also:** [`leafCount`](../i-l/leafCount.md) · [`resolve`](../m-r/resolve.md) · [`simplifyConstant`](../s-t/simplifyConstant.md) · [`splitUnit`](../s-t/splitUnit.md) · [`substitute`](../s-t/substitute.md)
<!-- END GENERATED -->

Discrete Fourier transform of a complex sequence.

## Details

- `fft(x)` with an array of `Complex` (of numbers, read as the real sequence) returns the transform as an array of `Complex` of the same length.
- A power-of-two length runs the radix-2 CPU kernel; any other length is still exact, through the compiled chirp-z path, so callers do not need to pad.
- The entries stay `Complex` on the CPU path; the GPU dispatch of this transform is a separate opt-in (`fftGpuDispatch` of `functions/gpu-kernels`).

## Examples

### Basic Examples

```ts
fft([1, 2, 3, 4])[0].re; // => 10
fft([1, 2, 3, 4])[1].toString(); // => "-2 + 2i"
```

## See Also

[`ifft`](../i-l/ifft.md) is the exact inverse, and [`fftGpuDispatch`](../../../functions/gpu-kernels/e-r/fftGpuDispatch.md) under `functions/gpu-kernels` is the measured opt-in GPU path.
