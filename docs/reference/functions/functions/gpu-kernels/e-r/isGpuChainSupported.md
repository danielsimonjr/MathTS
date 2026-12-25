# isGpuChainSupported

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/gpu-kernels/elementwise-gpu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/gpu-kernels/elementwise-gpu.ts)

**Surfaces:** functions export

**Usage**

```ts
isGpuChainSupported(ops: readonly string[]): ops is readonly GpuElementwiseOp[]
```

**See Also:** [`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) · [`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md) · [`resetGpuElementwise`](resetGpuElementwise.md)
<!-- END GENERATED -->

Type guard: whether every op of the chain has a WebGPU element-wise kernel.

## Details

- Returns `true` exactly when every name in `ops` is one of the fifteen supported ops: `abs`, `sin`, `cos`, `tan`, `exp`, `atan`, `sinh`, `tanh`, `log`, `log2`, `log10`, `atanh`, `sec`, `csc`, `cot`.
- The guard narrows `readonly string[]` to `readonly GpuElementwiseOp[]`, so a caller can test a chain once and dispatch it without a second validation.
- It checks only the op names. The dispatch still applies its other gates — GPU opt-in, the `GPU_MIN_ELEMENTS` size floor and device limits — so `true` here does not promise the GPU path will run.

## Examples

### Basic Examples

```ts
isGpuChainSupported(['sin', 'exp']); // => true
isGpuChainSupported(['log1p']); // => false
isGpuChainSupported([]); // => true
```

## See Also

[`elementwiseChainGpuDispatch`](elementwiseChainGpuDispatch.md) runs the chain, and its reduce variant [`elementwiseChainReduceGpuDispatch`](elementwiseChainReduceGpuDispatch.md) folds the output on the device.
