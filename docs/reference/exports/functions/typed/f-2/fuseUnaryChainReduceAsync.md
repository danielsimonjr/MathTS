# fuseUnaryChainReduceAsync

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/fused.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/fused.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`fused_chain`) · WebGPU (f32). Availability depends on the input and runtime policy.

**Usage**

```ts
function fuseUnaryChainReduceAsync(
  ops: WasmElementwiseOp[],
  xs: Float64Array,
  reduce: GpuReduceOp,
  options?: GpuChainOptions
): Promise<number>;
```

**See Also:** [`fuseUnaryChain`](fuseUnaryChain.md) · [`fuseUnaryChainAsync`](fuseUnaryChainAsync.md)
<!-- END GENERATED -->

Apply an operation chain and reduce to a single number, with the reduction on the device at the GPU tier.

## Details

- `ops`, `xs` — Chain names and `Float64Array` (as `fuseUnaryChain`).
- Returns a `Promise<number>` for the scalar; measured 1.35-1.7x faster than chaining then reducing in JS on large arrays.

## Examples

### Basic Examples

```ts
await fuseUnaryChainReduceAsync(['sin', 'exp'], Float64Array.of(0)); // => 1
```

## See Also

[`fuseUnaryChainAsync`](fuseUnaryChainAsync.md) returns the whole array.
