# createSyncManager

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/backends/gpu/Sync.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/backends/gpu/Sync.ts)

**Surfaces:** package root

**Usage**

```ts
createSyncManager(context: GPUContext, bufferPool: BufferPool, strategy?: SyncStrategy): SyncManager
```

<!-- END GENERATED -->

Create a `SyncManager` for CPU-GPU transfers with a fixed strategy.

## Details

- The manager stages uploads and downloads between CPU arrays and GPU buffers; `strategy` picks among `"immediate"`, `"lazy"` (the default), `"double-buffer"` and `"streaming"`.
- `context` and `bufferPool` are the WebGPU foundation objects that the transfers move data between; the manager keeps per-strategy statistics (uploads, downloads, bytes moved).
- The `"double-buffer"` and `"streaming"` strategies overlap transfer and compute with chunked staging buffers.

## Examples

### Basic Examples

```ts
// const sm = createSyncManager(getGlobalGPUContext(), bufferPool, 'double-buffer');
// await sm.upload(cpuData, gpuBuffer);
```

## See Also

[`getGlobalGPUContext`](<../../../gpu/(root)/d-s/getGlobalGPUContext.md>), [`getGpuDevice`](<../../../gpu/(root)/d-s/getGpuDevice.md>).
