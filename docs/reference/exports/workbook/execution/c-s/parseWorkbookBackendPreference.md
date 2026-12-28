# parseWorkbookBackendPreference

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/backend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/backend.ts)

**Surfaces:** package root

**Usage**

```ts
parseWorkbookBackendPreference(raw: unknown): WorkbookBackendPreference | undefined
```

**See Also:** [`configureBackend`](configureBackend.md) · [`getBackendDiagnostics`](getBackendDiagnostics.md) · [`getEnvBackendOverride`](getEnvBackendOverride.md) · [`resetBackendState`](resetBackendState.md)
<!-- END GENERATED -->

Normalize a backend name and return `'js'`, `'wasm'` or `'webgpu'` when the name is recognized.

## Details

- `parseWorkbookBackendPreference(raw)` trims surrounding whitespace and ignores letter case.
- An empty string, an unknown name or a non-string value yields `undefined`.
- Parsing only validates the name. The runtime checks availability when it configures the backend.

## Examples

### Basic Examples

Read backend names from a settings form.

```ts
parseWorkbookBackendPreference('  WebGPU '); // => 'webgpu'
parseWorkbookBackendPreference('WASM'); // => 'wasm'
parseWorkbookBackendPreference('gpu'); // => undefined
parseWorkbookBackendPreference(null); // => undefined
```

### Applications

Choose a default for an unrecognized setting.

```ts
const preference = parseWorkbookBackendPreference('auto') ?? 'js';
preference; // => 'js'
```

## See Also

[`getEnvBackendOverride`](getEnvBackendOverride.md) reads a setting from the environment. [`configureBackend`](configureBackend.md) tries to activate a backend.
