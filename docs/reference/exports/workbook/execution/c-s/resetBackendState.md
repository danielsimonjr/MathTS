# resetBackendState

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/backend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/backend.ts)

**Surfaces:** package root

**Usage**

```ts
resetBackendState(): void
```

**See Also:** [`configureBackend`](configureBackend.md) · [`getBackendDiagnostics`](getBackendDiagnostics.md) · [`getEnvBackendOverride`](getEnvBackendOverride.md) · [`parseWorkbookBackendPreference`](parseWorkbookBackendPreference.md)
<!-- END GENERATED -->

Restore JavaScript execution with double precision and clear the previous backend diagnostics.

## Details

- `resetBackendState()` disables GPU execution and clears the fallback reason, precision notice and recorded adapter availability.
- A WebAssembly module that has already loaded stays available. The reset leaves `MATHTS_BACKEND` unchanged.
- Until the next configuration, the requested backend reflects the environment preference when present. The active backend immediately returns to `'js'`.

## Examples

### Basic Examples

Reset the runtime between benchmark cases.

```ts
resetBackendState();
const info = getBackendDiagnostics();
info.active; // => 'js'
info.precision; // => 'f64'
info.fallbackReason; // => undefined
```

### Scope

Check that resetting the active backend preserves the environment preference.

```ts
const preference = getEnvBackendOverride();
await configureBackend('js');
resetBackendState();
getEnvBackendOverride() === preference; // => true
getBackendDiagnostics().requested === (preference ?? 'js'); // => true
```

## See Also

[`configureBackend`](configureBackend.md) starts a new selection. [`getBackendDiagnostics`](getBackendDiagnostics.md) reports the resulting state.
