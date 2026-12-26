# resetGpuFft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`gpu/src/dispatch/fft-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/dispatch/fft-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
resetGpuFft(): void
```

<!-- END GENERATED -->

Drop the cached GPU device resources of the FFT path.

## Details

- Destroys the pooled buffers and the cached per-stage and transpose uniform buffers, then clears the module cache; the next dispatch rebuilds everything.
- Call it after a device-loss event, or between tests that change the GPU context. A device-loss event also clears the cache on its own before the next call.
- The element-wise chain path keeps its own cache; [`resetGpuElementwise`](resetGpuElementwise.md) clears that one. Clearing one path does not touch the other.

## Examples

### Basic Examples

A reset leaves the size threshold in effect. A small input still signals a CPU fallback, even with GPU dispatch enabled.

```ts
resetGpuFft();
const pair = Float64Array.of(1, 0);
await fftGpuDispatch(pair, new Float64Array(2), false, { gpu: true }); // => null
```

## See Also

[`resetGpuElementwise`](resetGpuElementwise.md) is the matching reset of the element-wise chain path, and [`fftGpuDispatch`](fftGpuDispatch.md) is the dispatch that rebuilds the cache.
