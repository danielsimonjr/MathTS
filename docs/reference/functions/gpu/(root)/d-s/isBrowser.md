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

- Returns true when both `window` and `navigator` exist as globals. Node exposes neither, so a Node runner gets `false`.
- A Web Worker has `navigator` but no `window`, so a worker also reports `false`.
- The check reads no cache and requests no adapter, so the answer cannot change during the life of one runtime.

## Options

- None.

## Examples

### Basic Examples

```ts
isBrowser(); // => false
```

## See Also

[`hasWebGPUSurface`](hasWebGPUSurface.md) checks the WebGPU surface alone, and [`hasWebGPU`](hasWebGPU.md) folds the measured adapter state in.
