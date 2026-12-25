# correlateAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/direct-convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/direct-convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function correlateAsync(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<number[]>;
function correlateAsync(
  a: VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
function correlateAsync(
  a: readonly number[] | Float64Array,
  b: VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
function correlateAsync(
  a: readonly number[] | Float64Array | VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode: ConvMode = 'full',
  options?: GpuConvolveOptions
): Promise<number[] | OutputMatrix>;
```

**See Also:** [`convolve`](convolve.md) · [`convolveAsync`](convolveAsync.md) · [`correlate`](correlate.md)
<!-- END GENERATED -->

Asynchronous cross-correlation with opt-in WebGPU FFT acceleration.

## Details

- `a`, `b`, `mode`, `options` — As [`correlate`](correlate.md).
- Returns a `Promise`; equals the synchronous [`correlate`](correlate.md) result.

## Examples

### Basic Examples

```ts
// `await correlateAsync([1, 2], [1, 1])` gives [1, 3, 2].
```

## See Also

[[`correlate`](correlate.md)](correlate.md) stays synchronous.
