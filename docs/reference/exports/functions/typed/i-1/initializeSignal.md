# initializeSignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/registry.ts)

**Surfaces:** functions export

**Usage**

```ts
function initializeSignal(): Promise<void>;
```

**See Also:** [`terminateSignal`](../t-1/terminateSignal.md)
<!-- END GENERATED -->

Initialize the signal-processing worker pool.

## Details

- Await initialization before the first signal-processing job to warm up the shared worker pool. Await all outstanding jobs before shutting it down.

## Examples

### Basic Examples

```ts
await initializeSignal();
const spectrum = await parallelFFT(Float64Array.of(1, 0));
Array.from(spectrum.real); // => [1, 1]
await terminateSignal();
```

## See Also

[`terminateSignal`](../t-1/terminateSignal.md).
