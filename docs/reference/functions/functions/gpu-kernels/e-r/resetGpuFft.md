# resetGpuFft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/fft-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/fft-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
resetGpuFft(): void
```

**See Also:** [`fftGpuDispatch`](fftGpuDispatch.md)
<!-- END GENERATED -->

Drop the cached GPU device resources of the FFT path.

## Details

- Destroys the pooled buffers and the cached per-stage and transpose uniform buffers, then clears the module cache; the next dispatch rebuilds everything.
- Call it after a device-loss event, or between tests that change the GPU context. A device-loss event also clears the cache on its own before the next call.
- The element-wise chain path keeps its own cache; [`resetGpuElementwise`](resetGpuElementwise.md) clears that one. Clearing one path does not touch the other.

## Examples

### Basic Examples

```ts
resetGpuFft();
```

## See Also

[`resetGpuElementwise`](resetGpuElementwise.md) is the matching reset of the element-wise chain path, and [`fftGpuDispatch`](fftGpuDispatch.md) is the dispatch that rebuilds the cache.
