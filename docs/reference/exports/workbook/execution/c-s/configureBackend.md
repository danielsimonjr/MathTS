# configureBackend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/backend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/backend.ts)

**Surfaces:** package root

**Usage**

```ts
function configureBackend(preference?: WorkbookBackendPreference): Promise<BackendDiagnostics>;
```

**See Also:** [`getBackendDiagnostics`](getBackendDiagnostics.md) · [`getEnvBackendOverride`](getEnvBackendOverride.md) · [`parseWorkbookBackendPreference`](parseWorkbookBackendPreference.md) · [`resetBackendState`](resetBackendState.md)
<!-- END GENERATED -->

Request a computation backend and return the backend and precision available to the workbook.

## Details

- `await configureBackend(preference)` accepts `'js'`, `'wasm'` or `'webgpu'`. Omitting the argument uses `MATHTS_BACKEND` when valid and otherwise selects JavaScript.
- JavaScript and WebAssembly use double precision (`f64`). WebGPU opts eligible kernels into single precision (`f32`) above their size thresholds.
- When an accelerator is unavailable, the result records the request in `requested`, sets `active` to `'js'` and explains the fallback in `fallbackReason`.
- The selection is shared within the current runtime. A workbook or run can specify its own preference.

## Examples

### Basic Examples

Choose double-precision JavaScript explicitly.

```ts
const info = await configureBackend('js');
info.active; // => 'js'
info.precision; // => 'f64'
```

### Applications

Request WebAssembly and verify that the active backend still provides double precision when the runtime falls back to JavaScript.

```ts
const info = await configureBackend('wasm');
info.requested; // => 'wasm'
info.precision; // => 'f64'
info.active === 'wasm' || (info.active === 'js' && Boolean(info.fallbackReason)); // => true
resetBackendState();
```

## See Also

[`getBackendDiagnostics`](getBackendDiagnostics.md) reads the current selection. [`resetBackendState`](resetBackendState.md) restores the JavaScript default.
