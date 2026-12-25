# disableGpu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/flag.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/flag.ts)

**Surfaces:** functions export

**Usage**

```ts
disableGpu(): void
```

**See Also:** [`enableGpu`](enableGpu.md) · [`isGpuEnabled`](isGpuEnabled.md)
<!-- END GENERATED -->

Opt back out of the f32 WebGPU tier.

## Details

- Clears the process-global opt-in flag, so later implicit GPU routing stops; explicit entries such as `gpuMatmul` are unaffected and stay their own opt-in.
- Combined with [`isGpuEnabled`](isGpuEnabled.md) this is the switch pair for tests that must not depend on GPU availability, and for a caller that wants the exact f64 behavior after a stretch of f32 work.
- The flag by itself does not force the GPU on; it only removes the implicit tier's consent. Per-call `gpu` options still override it.

## Examples

### Basic Examples

```ts
enableGpu();
disableGpu();
isGpuEnabled(); // => false
```

## See Also

[`enableGpu`](enableGpu.md) sets the flag and [`isGpuEnabled`](isGpuEnabled.md) reads it.
