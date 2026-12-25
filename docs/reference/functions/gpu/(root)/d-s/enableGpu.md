# enableGpu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/flag.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/flag.ts)

**Surfaces:** functions export

**Usage**

```ts
enableGpu(): void
```

**See Also:** [`disableGpu`](disableGpu.md) · [`isGpuEnabled`](isGpuEnabled.md)
<!-- END GENERATED -->

Opt in to the f32 WebGPU tier for implicit GPU routing.

## Details

- Sets the process-global opt-in flag. It is **off by default**: the GPU computes in 32-bit float, and silently routing an f64 API onto it would be a precision change the caller never asked for.
- The flag gates **implicit** routing only. Explicitly named entries such as `gpuMatmul` are their own opt-in and do not read it.
- A dispatch that runs after this still checks its own gates — a device, the `GPU_MIN_ELEMENTS` size floor, op support and device limits — so the flag enables the tier, it does not force every call onto it.
- The flag is process-wide mutable state. A per-call `gpu` option on the dispatch paths overrides it for one call, which keeps a call self-describing when a dependency also touches the flag.

## Examples

### Basic Examples

```ts
enableGpu();
isGpuEnabled(); // => true
disableGpu();
isGpuEnabled(); // => false
```

## See Also

[`disableGpu`](disableGpu.md) opts back out and [`isGpuEnabled`](isGpuEnabled.md) reads the flag.
