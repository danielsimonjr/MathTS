# parallelFFTPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/fft.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/fft.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelFFTPower(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<Float64Array<ArrayBufferLike>>;
function parallelFFTPower(...args: unknown[]): Promise<Float64Array<ArrayBufferLike>>;
```

**See Also:** [`parallelFFT`](parallelFFT.md) · [`parallelFFTMagnitude`](parallelFFTMagnitude.md) · [`parallelIFFT`](parallelIFFT.md)
<!-- END GENERATED -->

FFT power spectrum `|X|^2` computed across workers.

## Details

- [`re`](../r-1/re.md), [`im`](../i-1/im.md) — Spectrum parts as `Float64Array`.
- Returns a `Promise<Float64Array>`.

## Examples

### Basic Examples

```ts
const power = await parallelFFTPower(Float64Array.of(3), Float64Array.of(4));
Array.from(power); // => [25]
```

## See Also

[`parallelFFTMagnitude`](parallelFFTMagnitude.md).
