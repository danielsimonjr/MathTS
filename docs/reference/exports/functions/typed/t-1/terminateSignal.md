# terminateSignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/registry.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/registry.ts)

**Surfaces:** functions export

**Usage**

```ts
function terminateSignal(): Promise<void>;
```

**See Also:** [`initializeSignal`](../i-1/initializeSignal.md)
<!-- END GENERATED -->

Terminate the signal-processing worker pool.

## Details

- The signal functions share the compute pool. Wait for pending jobs to finish before calling `terminateSignal()`. Await its promise to finish cleanup.

## Examples

### Basic Examples

The completed convolution remains available after shutdown.

```ts
await initializeSignal();
const filtered = await parallelConv(Float64Array.of(1, 2), Float64Array.of(1, 1));
await terminateSignal();
Array.from(filtered); // => [1, 3, 2]
```

## See Also

[`initializeSignal`](../i-1/initializeSignal.md).
