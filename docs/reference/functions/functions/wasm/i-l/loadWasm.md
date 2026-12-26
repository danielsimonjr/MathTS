# loadWasm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/wasm/WasmLoader.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/wasm/WasmLoader.ts)

**Surfaces:** functions export

**Usage**

```ts
function loadWasm(wasmPath?: string): Promise<boolean>;
```

**See Also:** [`isWasmLoaded`](isWasmLoaded.md)
<!-- END GENERATED -->

Opt in to the AssemblyScript WASM tier by loading the package's WebAssembly binary.

## Details

- Nothing loads the binary on its own: until `loadWasm()` resolves, every function runs its JavaScript path. Afterwards, each function whose WASM bridge has a measured win dispatches to AssemblyScript above that bridge's size threshold and falls back to JavaScript below it.
- `wasmPath` points at `mathts-as.wasm` (a path in Node, a URL in the browser) and defaults to the copy shipped in the package, co-located as `dist/wasm/mathts-as.wasm`.
- The binary's SHA-384 is checked against the `wasm-manifest.json` beside it before it is instantiated. A binary that fails the check throws; a binary that is missing, unreadable or mis-instantiated resolves `false` instead, so a later call may retry.
- The module is shared across the process; `isWasmLoaded` reports the state and concurrent calls share one in-flight load.

## Examples

### Basic Examples

Check the recorded state after loading. An unavailable binary leaves the JavaScript path active.

```ts
const ready = await loadWasm();
typeof ready; // => 'boolean'
isWasmLoaded() === ready; // => true
```

## See Also

[`isWasmLoaded`](isWasmLoaded.md) reports whether the module is loaded.
