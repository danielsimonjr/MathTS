# getGpuDevice

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/device.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/device.ts)

**Surfaces:** package root

**Usage**

```ts
function getGpuDevice(options?: GPUContextOptions): Promise<GPUDevice | null>;
```

**See Also:** [`resetGpuDevice`](resetGpuDevice.md)
<!-- END GENERATED -->

Resolves the shared GPU device.

## Details

- Concurrent callers coalesce onto one in-flight initialization promise: N calls share one device request, and the promise is then cached until [`resetGpuDevice`](resetGpuDevice.md) clears it.
- The promise resolves to the `GPUDevice`, or to `null` when no adapter exists or initialization fails. It never rejects.
- Device loss is recoverable: the device's `lost` promise triggers a reset the moment it fires, so the next call re-acquires a fresh device instead of handing out the dead one forever.
- Every consumer in the monorepo shares this one device, so one call is the whole device surface a caller needs.

## Options

- The optional object carries the `GPUContext` options:
  - `preferHighPerformance` (default `true`): `false` passes `'low-power'` to the adapter request.
  - `requiredFeatures`: the device features the context requires.
  - `requiredLimits`: the device limits the context requires.
  - `label`: a debug label, `'MathTS-Global'` by default.

## Examples

### Basic Examples

```ts
const device = await getGpuDevice();
device === null || typeof device.createBuffer === 'function'; // => true
```

## See Also

[`resetGpuDevice`](resetGpuDevice.md) clears the cached promise, [`initializeGlobalGPU`](initializeGlobalGPU.md) initializes the underlying context, and [`getGlobalGPUContext`](getGlobalGPUContext.md) holds that context.
