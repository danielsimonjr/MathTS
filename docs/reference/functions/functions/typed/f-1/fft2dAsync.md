# fft2dAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function fft2dAsync(
  xInput: NativeMatrixInput<number[][]>,
  options?: GpuFftOptions
): Promise<{ real: number[][]; imag: number[][] }>;
```

**See Also:** [`fft2d`](fft2d.md) · [`fourier`](fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->
