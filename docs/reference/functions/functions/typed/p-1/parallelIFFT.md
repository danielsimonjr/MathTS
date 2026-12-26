# parallelIFFT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fft.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WebGPU (f32) · worker pool (`fftBatch`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelIFFT(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<GpuFftResult>;
function parallelIFFT(...args: unknown[]): Promise<GpuFftResult>;
```

**Aliases:** `ifft`

**See Also:** [`parallelFFT`](parallelFFT.md) · [`parallelFFTMagnitude`](parallelFFTMagnitude.md) · [`parallelFFTPower`](parallelFFTPower.md)
<!-- END GENERATED -->

Parallel inverse FFT; async with worker and GPU tiers.

## Details

- [`re`](../r-1/re.md), [`im`](../i-1/im.md) — `Float64Array` spectrum parts.
- Returns a `Promise` of the result.

## Examples

### Basic Examples

```ts
const signal = await parallelIFFT(Float64Array.of(2, 0), Float64Array.of(0, 0));
Array.from(signal.real); // => [1, 1]
```

## See Also

[`parallelFFT`](parallelFFT.md).
