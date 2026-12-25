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

Clear the cached shared-device promise so the next request re-initializes.

## Details

- The device cache of [`getGpuDevice`](getGpuDevice.md) is one in-flight promise; this call drops it, so the next call starts a fresh initialization instead of reusing a lost device.
- Also resets the WebGPU availability cache ([`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md)), which re-arms the adapter probe.
- `getGpuDevice` itself calls this on a device-lost event, so an ordinary caller meets it only between tests or after an explicit device reset.

## Examples

`resetGpuDevice()` has no return value:

```ts
resetGpuDevice();
resetWebGPUAvailabilityCache();
```

## See Also

[`getGpuDevice`](getGpuDevice.md), [`resetWebGPUAvailabilityCache`](resetWebGPUAvailabilityCache.md), [`destroyGlobalGPU`](destroyGlobalGPU.md).
