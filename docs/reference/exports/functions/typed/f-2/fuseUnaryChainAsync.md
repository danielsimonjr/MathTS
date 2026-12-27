# fuseUnaryChainAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/fused.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/fused.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`fused_chain`) · WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function fuseUnaryChainAsync(
  ops: WasmElementwiseOp[],
  xs: Float64Array,
  options?: GpuChainOptions
): Promise<Float64Array>;
```

**See Also:** [`fuseUnaryChain`](fuseUnaryChain.md) · [`fuseUnaryChainReduceAsync`](fuseUnaryChainReduceAsync.md)
<!-- END GENERATED -->

Async sibling of `fuseUnaryChain` that may run the chain on the GPU.

## Details

- `ops`, `xs` — Chain names and `Float64Array`, as `fuseUnaryChain`.
- Returns a `Promise<Float64Array>`; the sync `fuseUnaryChain` keeps its synchronous contract.

## Examples

### Basic Examples

```ts
const result = await fuseUnaryChainAsync(['sin', 'exp'], Float64Array.of(0));
Array.from(result); // => [1]
```

## See Also

[`fuseUnaryChain`](fuseUnaryChain.md) is the synchronous tier.
