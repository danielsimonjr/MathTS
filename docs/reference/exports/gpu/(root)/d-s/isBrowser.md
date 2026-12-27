# isBrowser

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/detect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/detect.ts)

**Surfaces:** package root

**Usage**

```ts
isBrowser(): boolean
```

**See Also:** [`detectGPUCapabilities`](detectGPUCapabilities.md) · [`disableGpuUnavailableWarnings`](disableGpuUnavailableWarnings.md) · [`enableGpuUnavailableWarnings`](enableGpuUnavailableWarnings.md) · [`getGPUAdapter`](getGPUAdapter.md) · [`getMaxMatrixSize`](getMaxMatrixSize.md) · [`getRecommendedWorkgroupSize`](getRecommendedWorkgroupSize.md) · [`hasWebGPU`](hasWebGPU.md) · [`hasWebGPUSurface`](hasWebGPUSurface.md)
<!-- END GENERATED -->

Reports whether the current runtime looks like a browser.

## Details

- Returns `true` when both `window` and `navigator` exist as globals. A Node process can have `navigator` but still lack `window`.
- A Web Worker has `navigator` but no `window`, so a worker also reports `false`.
- Each call checks the current globals without requesting a GPU adapter.

## Examples

### Basic Examples

```ts
const hasGlobals = typeof window !== 'undefined' && typeof navigator !== 'undefined';
isBrowser() === hasGlobals; // => true
```

## See Also

[`hasWebGPUSurface`](hasWebGPUSurface.md) checks the WebGPU surface alone, and [`hasWebGPU`](hasWebGPU.md) folds the measured adapter state in.
