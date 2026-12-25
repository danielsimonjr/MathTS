# isGpuEnabled

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/flag.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/flag.ts)

**Surfaces:** functions export

**Usage**

```ts
isGpuEnabled(): boolean
```

**See Also:** [`disableGpu`](disableGpu.md) · [`enableGpu`](enableGpu.md)
<!-- END GENERATED -->

Whether the f32 WebGPU tier has been opted into.

## Details

- Returns the state of the process-global opt-in flag: `false` by default, `true` after [`enableGpu`](enableGpu.md), `false` again after [`disableGpu`](disableGpu.md).
- The flag gates **implicit** GPU routing only — an ordinary call that the library decides underneath to run on the GPU. Explicitly named entries such as `gpuMatmul` are their own opt-in and do not read the flag.
- The flag never switches on its own. Any dependency that calls `enableGpu()` changes the behavior of every later implicit call in the process, which is why a per-call `gpu` option exists on the dispatchers.
- The flag by itself does not guarantee the GPU runs: each dispatch still checks for a device, a size floor (`GPU_MIN_ELEMENTS`) and op support before committing.

## Examples

### Basic Examples

```ts
isGpuEnabled(); // => false
enableGpu();
isGpuEnabled(); // => true
disableGpu();
isGpuEnabled(); // => false
```

## See Also

[`enableGpu`](enableGpu.md) and [`disableGpu`](disableGpu.md) set the flag.
