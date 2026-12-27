# fuseUnaryChain

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/fast-paths/fused.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/fast-paths/fused.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`fused_chain`). Availability depends on the input and runtime policy.

**Usage**

```ts
fuseUnaryChain(ops: WasmElementwiseOp[], xs: Float64Array): Float64Array
```

**See Also:** [`fuseUnaryChainAsync`](fuseUnaryChainAsync.md) · [`fuseUnaryChainReduceAsync`](fuseUnaryChainReduceAsync.md)
<!-- END GENERATED -->

Apply a chain of unary elementwise operations with the array resident in WASM memory across the whole chain.

## Details

- `ops` — Names of the chain steps (for example `['sin', 'exp']` gives `exp(sin(x))`).
- `xs` — `Float64Array` input.
- One copy in and one copy out amortizes across the chain; below threshold or without WASM a sequential scalar pass runs, so the result stays correct.

## Examples

### Basic Examples

```ts
fuseUnaryChain(['sin', 'exp'], Float64Array.of(0, 1)); // => [1, 2.319776824715853]
```

## See Also

[`fuseUnaryChainAsync`](fuseUnaryChainAsync.md) may run the chain on the GPU.
