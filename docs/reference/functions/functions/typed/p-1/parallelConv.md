# parallelConv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelConv(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<Float64Array<ArrayBufferLike>>;
function parallelConv(...args: unknown[]): Promise<Float64Array<ArrayBufferLike>>;
```

**See Also:** [`autoCorrelation`](../a-2/autoCorrelation.md) · [`crossCorrelation`](../c-4/crossCorrelation.md) · [`parallelAutoCorr`](parallelAutoCorr.md) · [`parallelXCorr`](parallelXCorr.md)
<!-- END GENERATED -->

Parallel 1-D convolution by the convolution theorem: `conv(x, h) = IFFT(FFT(x) * FFT(h))`.

## Details

- `x`, `h` — `Float64Array` inputs.
- Returns a `Promise<Float64Array>`; the worker path runs for large inputs.

## Examples

### Basic Examples

```ts
// `await parallelConv(Float64Array.of(1, 2), Float64Array.of(1, 1))` gives [1, 3, 2].
```

## See Also

[[`convolve`](../c-3/convolve.md)](../c-3/convolve.md).
