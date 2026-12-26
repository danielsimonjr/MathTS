# parallelFFT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fft.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WebGPU (f32) · worker pool (`fftBatch`). Availability depends on the input and runtime policy.

**Usage**

```ts
parallelFFT(a: readonly number[]): { real: Float64Array; imag: Float64Array; originalLength: number; }
function parallelFFT(a: NumberTypedArray): Promise<{ real: Float64Array; imag: Float64Array; originalLength: number; }>;
```

**Aliases:** `fft`

**See Also:** [`parallelFFTMagnitude`](parallelFFTMagnitude.md) · [`parallelFFTPower`](parallelFFTPower.md) · [`parallelIFFT`](parallelIFFT.md)
<!-- END GENERATED -->

FFT with typed dispatch: synchronous for plain arrays, worker-parallel for `NumberTypedArray`.

## Details

- `a` — Plain array (synchronous `{ real, imag, originalLength }`) or typed array (`Promise`).
- The transform is zero-padded to a power of two; `originalLength` reports the input length.

## Examples

### Basic Examples

```ts
parallelFFT([1, 2, 3, 4]).originalLength; // => 4
const spectrum = await parallelFFT(Float64Array.of(1, 0));
Array.from(spectrum.real); // => [1, 1]
```

## See Also

[`parallelIFFT`](parallelIFFT.md) is the inverse, [`parallelFFTMagnitude`](parallelFFTMagnitude.md) and [`parallelFFTPower`](parallelFFTPower.md) reduce.
