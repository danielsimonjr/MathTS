# getBackendDiagnostics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/backend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/backend.ts)

**Surfaces:** package root

**Usage**

```ts
getBackendDiagnostics(): BackendDiagnostics
```

**See Also:** [`configureBackend`](configureBackend.md) · [`getEnvBackendOverride`](getEnvBackendOverride.md) · [`parseWorkbookBackendPreference`](parseWorkbookBackendPreference.md) · [`resetBackendState`](resetBackendState.md)
<!-- END GENERATED -->

Return a snapshot of the requested backend, the active backend and the precision in use.

## Details

- `getBackendDiagnostics()` reads the runtime's current state. Calling it does not initialize an accelerator.
- Before configuration, `requested` reflects a valid environment preference or defaults to `'js'`. The initial active backend is JavaScript.
- `wasmAvailable` reflects a loaded WebAssembly module. `webgpuAvailable` reflects the recorded adapter check. A capability can remain available while another backend is active.
- Use `fallbackReason` to explain a fallback and `precisionNotice` to describe WebGPU precision when present.

## Examples

### Basic Examples

Read the active precision after selecting JavaScript.

```ts
await configureBackend('js');
const info = getBackendDiagnostics();
[info.requested, info.active, info.precision]; // => ['js', 'js', 'f64']
```

### Applications

Keep a snapshot with a calculation report. A later selection leaves the saved request unchanged.

```ts
await configureBackend('wasm');
const saved = getBackendDiagnostics();
await configureBackend('js');
saved.requested; // => 'wasm'
getBackendDiagnostics().requested; // => 'js'
```

## See Also

[`configureBackend`](configureBackend.md) selects a backend. [`getEnvBackendOverride`](getEnvBackendOverride.md) reads the preference supplied by the environment.
