# isWasmLoaded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/wasm/WasmLoader.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/wasm/WasmLoader.ts)

**Surfaces:** functions export

**Usage**

```ts
isWasmLoaded(): boolean
```

**See Also:** [`loadWasm`](loadWasm.md)
<!-- END GENERATED -->

Whether the AssemblyScript WASM module is loaded.

## Details

- Returns `false` until [`loadWasm`](loadWasm.md) resolves `true`, and `true` afterwards for the life of the process.
- The WASM tier is opt-in and remains size-gated: `true` here means the binaries are available to the bridges, not that a particular call will use WASM — each bridge still applies its measured size band.
- A failed load does not flip the flag: the loader stays unloaded and a later call may retry.

## Examples

### Basic Examples

The readiness flag agrees with the result of a completed load, including a retry.

```ts
const first = await loadWasm();
const second = await loadWasm();
isWasmLoaded() === second; // => true
!first || second; // => true
```

## See Also

[`loadWasm`](loadWasm.md) loads and integrity-checks the module.
