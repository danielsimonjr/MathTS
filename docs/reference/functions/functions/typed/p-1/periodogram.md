# periodogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/spectral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/spectral.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
periodogram(samples: number[] | Float64Array<ArrayBufferLike>, options?: PeriodogramOptions | undefined): { psd: number[]; frequencies: number[]; }
periodogram(samples: VectorMatrix, options?: PeriodogramOptions | undefined): { psd: number[]; frequencies: number[]; }
```

**See Also:** [`fft2d`](../f-1/fft2d.md) · [`fft2dAsync`](../f-1/fft2dAsync.md) · [`fourier`](../f-1/fourier.md) · [`hilbertTransform`](../h-3/hilbertTransform.md) · [`invFourier`](../i-1/invFourier.md) · [`spectrogram`](../s-2/spectrogram.md)
<!-- END GENERATED -->

Power spectral density by the periodogram of the whole signal.

## Details

- `samples` — Signal.
- `options` — Window, `nfft`, and scaling options.
- Returns `{ psd, frequencies }`.

## Examples

### Basic Examples

```ts
periodogram([1, 2, 3]).psd.length; // => 3
```

## See Also

[`welchPSD`](../w-z/welchPSD.md) averages segments.
