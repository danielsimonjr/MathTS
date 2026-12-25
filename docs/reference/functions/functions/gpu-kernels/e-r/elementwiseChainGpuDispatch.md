# elementwiseChainGpuDispatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/elementwise-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/elementwise-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
function elementwiseChainGpuDispatch(
  ops: readonly string[],
  xs: Float64Array | Float32Array,
  options?: GpuChainOptions
): Promise<Float32Array | null>;
```

**See Also:** [`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md) · [`isGpuChainSupported`](isGpuChainSupported.md) · [`resetGpuElementwise`](resetGpuElementwise.md)
<!-- END GENERATED -->

Run a fused element-wise chain on the WebGPU compute path, or return `null` for the caller to fall back to a CPU tier.

## Details

- `ops` is applied left to right to every sample: `['sin', 'exp']` computes `exp(sin(x))`.
- Supported ops are `abs`, `sin`, `cos`, `tan`, `exp`, `atan`, `sinh`, `tanh`, `log`, `log2`, `log10`, `atanh`, `sec`, `csc` and `cot`. `expm1`, `log1p` and `erfc` have no kernel on purpose: their f32 approximations are measurably wrong near zero, so chains containing them fall back.
- The call gates on four conditions and returns `null` — it never throws — when any fails: the GPU tier is not opted in (the global [`enableGpu`](<../../../gpu/(root)/d-s/enableGpu.md>) flag, or the per-call `gpu` option), `ops` is empty, `xs.length` is below `GPU_MIN_ELEMENTS` (65,536), or some op has no GPU kernel.
- Work runs on the device in 32-bit float; a `Float64Array` input is copied to an `f32` buffer with the typed-array constructor. Out-of-domain results (`log(0)`, `atanh(2)`) are pinned to the IEEE values, so the GPU tier agrees with the CPU tiers on every device.
- All passes share one command encoder and one submit: input uploads once, every op ping-pongs two pooled storage buffers on the device, and the result is read back once. Buffer pool and shaders are cached per device; [`resetGpuElementwise`](resetGpuElementwise.md) drops them.
- Device limits are checked before submit (`maxComputeWorkgroupsPerDimension`, `maxStorageBufferBindingSize`, `maxBufferSize`), and a validation error scope rejects silently wrong zero-filled results: either failure returns `null`.
- The optional third argument takes `backend` (`'auto'` default, `'webgpu'`, `'webgl2'` or `'cpu'`) and `gpu` (a per-call override of the global flag).

## Examples

### Basic Examples

In a caller that awaits the promise (the returned `Float32Array` holds f32-precision values):

```ts
// const out = await elementwiseChainGpuDispatch(['sin', 'exp'], xs, { gpu: true });
// null, or a Float32Array of exp(sin(x)) for every sample.
```

## See Also

[`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md) keeps the chain on the device and reduces it to one number there, and [`isGpuChainSupported`](isGpuChainSupported.md) tests a chain before dispatching it.
