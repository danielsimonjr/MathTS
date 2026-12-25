# terminateSignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/registry.ts)

**Surfaces:** functions export

**Usage**

```ts
function terminateSignal(): Promise<void>;
```

**See Also:** [`initializeSignal`](../i-1/initializeSignal.md)
<!-- END GENERATED -->

Terminate the signal-processing worker pool.

## Details

- Returns a `Promise<void>`.

## Examples

### Basic Examples

```ts
// `await terminateSignal()` releases the pool warm-up.
```

## See Also

[`initializeSignal`](../i-1/initializeSignal.md).
