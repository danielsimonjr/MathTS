# fft2dAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function fft2dAsync(
  xInput: NativeMatrixInput<number[][]>,
  options?: GpuFftOptions
): Promise<{ real: number[][]; imag: number[][] }>;
```

**See Also:** [`fft2d`](fft2d.md) · [`fourier`](fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Asynchronous 2-D FFT with opt-in single-submission WebGPU path.

## Details

- `x`, `options` — Matrix and `{ gpu: true }` style options.
- The GPU tier needs both dimensions powers of two and at least 262,144 elements; other cases fall back to exact f64 [`fft2d`](fft2d.md).

## Examples

### Basic Examples

```ts
const spectrum = await fft2dAsync([
  [1, 2],
  [3, 4],
]);
spectrum.real[0][0]; // => 10
```

## See Also

[`fft2d`](fft2d.md).
