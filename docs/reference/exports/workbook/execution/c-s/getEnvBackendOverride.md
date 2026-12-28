# getEnvBackendOverride

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/execution/backend.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/execution/backend.ts)

**Surfaces:** package root

**Usage**

```ts
getEnvBackendOverride(): WorkbookBackendPreference | undefined
```

**See Also:** [`configureBackend`](configureBackend.md) · [`getBackendDiagnostics`](getBackendDiagnostics.md) · [`parseWorkbookBackendPreference`](parseWorkbookBackendPreference.md) · [`resetBackendState`](resetBackendState.md)
<!-- END GENERATED -->

Read the workbook backend preference from the `MATHTS_BACKEND` environment variable.

## Details

- `getEnvBackendOverride()` reads the current environment on each call. It trims whitespace and returns valid names in lowercase.
- The result is `undefined` when the variable is absent, blank or invalid, or when the runtime lacks a process environment.
- A backend specified explicitly in `configureBackend(preference)` takes precedence over the environment setting. The environment value remains available for diagnostics.

## Examples

### Basic Examples

Read the configured preference or use JavaScript as a default.

```ts
const preference = getEnvBackendOverride() ?? 'js';
['js', 'wasm', 'webgpu'].includes(preference); // => true
```

### Applications

Check whether diagnostics reflect the currently configured environment, even when a job explicitly requests JavaScript.

```ts
const job = await configureBackend('js');
job.active; // => 'js'
job.envOverride === getEnvBackendOverride(); // => true
```

## See Also

[`parseWorkbookBackendPreference`](parseWorkbookBackendPreference.md) validates an arbitrary input. [`getBackendDiagnostics`](getBackendDiagnostics.md) reports the active backend and precision.
