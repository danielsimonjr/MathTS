# initTypedWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/typed-function/mathts-typed.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/typed-function/mathts-typed.ts)

**Surfaces:** package root

**Usage**

```ts
function initTypedWasm(options?: { preferWasm?: boolean }): Promise<boolean>;
```

**See Also:** [`create`](create.md) · [`createMathTSTyped`](createMathTSTyped.md) · [`createTypedFunction`](createTypedFunction.md) · [`isTypedWasmAvailable`](isTypedWasmAvailable.md) · [`mathTyped`](mathTyped.md) · [`typed`](typed.md)
<!-- END GENERATED -->

Initialize WASM-accelerated dispatch for the typed functions.

## Details

- `initTypedWasm(options)` is asynchronous: it resolves to `true` when WASM dispatch is initialized and to `false` when the module falls back to pure JavaScript.
- The call goes through typed-function's unified `typed.init` API, with automatic fallback when WASM is not reachable; a thrown initialization error is caught and read as `false`.
- The first call decides: later calls return the remembered result without re-initializing, and `resetWasm()` on the typed instance clears that state.
- `preferWasm` (default `true`) is passed through to the underlying `init`.
- Call it once before the first typed dispatch when WASM-accelerated signatures matter; the JS path stays correct without it.

## Options

- **preferWasm**
  - Default: `true`.
  - Whether to prefer the WASM dispatch engine over the pure JavaScript one.

## Examples

### Basic Examples

This call is asynchronous, so the example states the result in prose: `initTypedWasm()` resolves to a boolean — `true` when WASM dispatch was initialized on this engine, `false` when it fell back to JavaScript.

## See Also

[`isTypedWasmAvailable`](isTypedWasmAvailable.md) reports the active state, and [`mathTyped`](mathTyped.md) is the instance whose dispatch the WASM path serves.
