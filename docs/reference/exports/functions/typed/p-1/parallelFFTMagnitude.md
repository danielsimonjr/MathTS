# parallelFFTMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fft.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelFFTMagnitude(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<Float64Array<ArrayBufferLike>>;
function parallelFFTMagnitude(...args: unknown[]): Promise<Float64Array<ArrayBufferLike>>;
```

**See Also:** [`parallelFFT`](parallelFFT.md) · [`parallelFFTPower`](parallelFFTPower.md) · [`parallelIFFT`](parallelIFFT.md)
<!-- END GENERATED -->

FFT magnitude spectrum computed across workers.

## Details

- [`re`](../r-1/re.md), [`im`](../i-1/im.md) — Spectrum parts as `Float64Array`.
- Returns a `Promise<Float64Array>` of magnitudes.

## Examples

### Basic Examples

```ts
const magnitude = await parallelFFTMagnitude(Float64Array.of(3), Float64Array.of(4));
Array.from(magnitude); // => [5]
```

## See Also

[`parallelFFTPower`](parallelFFTPower.md).
