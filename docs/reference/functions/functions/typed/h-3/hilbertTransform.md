# hilbertTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hilbertTransform(x: number[]): number[]
hilbertTransform(a: VectorMatrix): OutputMatrix
```

**See Also:** [`fft2d`](../f-1/fft2d.md) · [`fft2dAsync`](../f-1/fft2dAsync.md) · [`fourier`](../f-1/fourier.md) · [`invFourier`](../i-1/invFourier.md) · [`periodogram`](../p-1/periodogram.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Hilbert transform of a real signal via FFT.

## Details

- `x` — Real signal; the result has the same length.

## Examples

### Basic Examples

```ts
hilbertTransform([1, 2]).length; // => 2
```

## See Also

[`unwrapPhase`](../u-v/unwrapPhase.md) works on phases.
