# elementwiseChainReduceGpuDispatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/elementwise-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/elementwise-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
function elementwiseChainReduceGpuDispatch(
  ops: readonly string[],
  xs: Float64Array | Float32Array,
  reduce: GpuReduceOp,
  options?: GpuChainOptions
): Promise<number | null>;
```

**See Also:** [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) · [`isGpuChainSupported`](isGpuChainSupported.md) · [`resetGpuElementwise`](resetGpuElementwise.md)
<!-- END GENERATED -->

Run a fused element-wise chain on the GPU and reduce its output on the device to one number.

## Details

- `ops` is applied left to right on the device, then `reduce` (`'sum'`, `'max'` or `'min'`) runs in a second compute pass; the read fetches one f32 value per workgroup of partials instead of the whole array.
- Gates are the same as [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md)': GPU opt-in, a non-empty `ops`, at least `GPU_MIN_ELEMENTS` (65,536) samples, and a supported op set; an unsupported `reduce` also returns `null`. The call never throws.
- An empty `ops` is declined on purpose: a standalone reduction uploads the array only to produce one number and measures slower than a plain JS sum, so the CPU is the right tier when no chain work rides along.
- For `'sum'` the on-device reduction is a tree reduction, so its error grows with `log(n)` rather than linearly in the sample count — better conditioned than the sequential JS loop it replaces, though it still computes in f32.
- Work is serialized per process through the GPU promise chain; buffers come from the pool, and all passes of chain and reduction share one encoder and submit.
- Measured end to end on NVIDIA Pascal at `sum(exp(sin(x)))`: 25.4 ms at 1,048,576 samples against 96.8 ms for a WASM chain with a JS sum; around 1.4x over the plain GPU chain at that size.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const total = await elementwiseChainReduceGpuDispatch(['sin', 'exp'], xs, 'sum', { gpu: true });
// null, or the sum of exp(sin(x)) over every sample, computed in f32.
```

## See Also

[`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) returns the whole chain instead of the reduction, and [`isGpuChainSupported`](isGpuChainSupported.md) tests the chain first.
