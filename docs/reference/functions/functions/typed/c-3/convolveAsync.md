# convolveAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/direct-convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/direct-convolution.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function convolveAsync(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<number[]>;
function convolveAsync(
  a: VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
function convolveAsync(
  a: readonly number[] | Float64Array,
  b: VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
```

**See Also:** [`convolve`](convolve.md) · [`correlate`](correlate.md) · [`correlateAsync`](correlateAsync.md)
<!-- END GENERATED -->

Asynchronous 1-D convolution with opt-in WebGPU FFT acceleration for large inputs.

## Details

- `a`, `b`, `mode`, `options` — As [`convolve`](convolve.md), plus GPU options.
- Returns a `Promise<number[]>` (or matrix). Falls back transparently to exact f64 CPU execution below the GPU threshold.

## Examples

### Basic Examples

```ts
await convolveAsync([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[`convolve`](convolve.md) stays synchronous.
