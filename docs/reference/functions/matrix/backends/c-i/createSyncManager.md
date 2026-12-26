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

- Supply a `GPUContext` and a `BufferPool` for the same context. You can inspect the manager before initializing a device.
- Choose `'immediate'`, `'lazy'` (default), `'double-buffer'` or `'streaming'`. An immediate upload waits for the device queue to finish submitted work.
- `getStats()` reports the strategy and transfer counts. Use `destroy()` to release staging buffers when finished.

## Examples

### Basic Examples

```ts
const ctx = new GPUContext();
const pool = new BufferPool(ctx);
const manager = createSyncManager(ctx, pool, 'double-buffer');
manager.getStats().strategy; // => 'double-buffer'
manager.getStats().pendingTransfers; // => 0
manager.destroy();
pool.destroy();
```

## See Also

[`getGlobalGPUContext`](<../../../gpu/(root)/d-s/getGlobalGPUContext.md>), [`getGpuDevice`](<../../../gpu/(root)/d-s/getGpuDevice.md>).
