# initializeSignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/registry.ts)

**Surfaces:** functions export

**Usage**

```ts
function initializeSignal(): Promise<void>;
```

**See Also:** [`terminateSignal`](../t-1/terminateSignal.md)
<!-- END GENERATED -->

Initialize the signal-processing worker pool.

## Details

- Returns a `Promise<void>`; call it before parallel signal functions for explicit warm-up.

## Examples

### Basic Examples

```ts
// `await initializeSignal()` warms the pool; terminateSignal() releases it.
```

## See Also

[`terminateSignal`](../t-1/terminateSignal.md).
