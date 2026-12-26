# resetGpuDevice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/device.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/device.ts)

**Surfaces:** package root

**Usage**

```ts
resetGpuDevice(): void
```

**See Also:** [`getGpuDevice`](getGpuDevice.md)
<!-- END GENERATED -->

Clears the cached device promise so the next device request re-initializes.

## Details

- The call clears the in-flight promise that [`getGpuDevice`](getGpuDevice.md) coalesces on and caches, so the next call starts a fresh initialization instead of replaying the old resolution.
- It also clears the adapter-availability cache, so [`hasWebGPU`](hasWebGPU.md) answers from the surface alone until an adapter request records again.
- Call it between tests, or when a device-lost event needs a manual retry (the device layer resets itself on loss).
- When nothing was cached, the call changes nothing.

## Options

- None.

## Examples

### Basic Examples

```ts
const before = getGlobalGPUContext().status;
resetGpuDevice();
getGlobalGPUContext().status === before; // => true
```

## See Also

[`getGpuDevice`](getGpuDevice.md) holds the cache this call clears, and [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md) clears the adapter record alone.
