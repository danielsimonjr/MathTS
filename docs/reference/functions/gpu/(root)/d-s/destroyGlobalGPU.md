# destroyGlobalGPU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/GPUContext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/GPUContext.ts)

**Surfaces:** package root

**Usage**

```ts
destroyGlobalGPU(): void
```

**See Also:** [`getGlobalGPUContext`](getGlobalGPUContext.md) · [`initializeGlobalGPU`](initializeGlobalGPU.md) · [`initializeGlobalGPUWithReason`](initializeGlobalGPUWithReason.md)
<!-- END GENERATED -->

Drops the process-wide GPU context and releases its device.

## Details

- The call destroys the device when one is live, drops the singleton so the next [`getGlobalGPUContext`](getGlobalGPUContext.md) call builds a fresh context, and clears the adapter-availability cache that [`hasWebGPU`](hasWebGPU.md) reads.
- A fresh context again stands at `status 'uninitialized'`, so after this call every initialize call re-runs the full detection path.
- The call is safe when no context exists: there is nothing to destroy and nothing recorded.

## Options

- None.

## Examples

### Basic Examples

```ts
const first = getGlobalGPUContext();
destroyGlobalGPU();
getGlobalGPUContext() === first; // => false
getGlobalGPUContext().status; // => 'uninitialized'
```

## See Also

[`getGlobalGPUContext`](getGlobalGPUContext.md) holds the singleton this call drops, and [`resetGpuDevice`](resetGpuDevice.md) clears the device layer without dropping the context.
