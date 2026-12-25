# resetGpuElementwise

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/elementwise-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/elementwise-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
resetGpuElementwise(): void
```

**See Also:** [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) · [`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md) · [`isGpuChainSupported`](isGpuChainSupported.md)
<!-- END GENERATED -->

Drop the cached GPU device resources of the element-wise chain path.

## Details

- Destroys the pooled buffers and discards the registered shaders of the element-wise chain path, then clears its module cache; the next dispatch rebuilds everything.
- Call it after a device-loss event, or between tests that change the GPU context, so no stale buffer handle or shader from a dead device is reused.
- The FFT path keeps its own cache; [`resetGpuFft`](resetGpuFft.md) clears that one. Clearing one path does not touch the other.

## Examples

### Basic Examples

```ts
resetGpuElementwise();
```

## See Also

[`resetGpuFft`](resetGpuFft.md) is the matching reset of the FFT path, and [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) is the dispatch that rebuilds the cache.
