# convolveAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/direct-convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/direct-convolution.ts)

**Surfaces:** functions export · expression scope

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
function convolveAsync(
  a: readonly number[] | Float64Array | VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode: ConvMode = 'full',
  options?: GpuConvolveOptions
): Promise<number[] | OutputMatrix>;
```

**See Also:** [`convolve`](convolve.md) · [`correlate`](correlate.md) · [`correlateAsync`](correlateAsync.md)
<!-- END GENERATED -->
