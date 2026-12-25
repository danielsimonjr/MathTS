# isTypedWasmAvailable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
isTypedWasmAvailable(): boolean
```

**See Also:** [`create`](create.md) · [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`initTypedWasm`](initTypedWasm.md) · [`mathTyped`](mathTyped.md) · [`typed`](typed.md)
<!-- END GENERATED -->

Report whether typed-function WASM dispatch is active.

## Details

- `isTypedWasmAvailable()` returns `true` while the WASM dispatch engine of typed-function is initialized.
- The check reads typed-function's own `isWasmEnabled` when it exists and the tracked state of `initTypedWasm` otherwise, so the answer reflects the live engine state.
- WASM dispatch is opt-in: the value is `false` until something calls `initTypedWasm` successfully, and dispatch then stays on the pure JavaScript path.

## Options

- None.

## Examples

### Basic Examples

```ts
isTypedWasmAvailable(); // => false
```

## See Also

[`initTypedWasm`](initTypedWasm.md) turns the WASM dispatch engine on, and [`mathTyped`](mathTyped.md) is the shared dispatch instance.
