# initializePool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/pool-lifecycle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/pool-lifecycle.ts)

**Surfaces:** functions export

**Usage**

```ts
function initializePool(): Promise<void>;
```

**See Also:** [`getComputePool`](getComputePool.md) · [`shouldParallelize`](../m-s/shouldParallelize.md) · [`terminatePool`](../t-v/terminatePool.md)
<!-- END GENERATED -->

Prepare the shared compute pool for parallel work.

## Details

- Await `initializePool()` before submitting work. After a shutdown, call it again to re-enable the pool.
- Initialization starts the configured minimum number of workers. Further workers can start on demand.
- Finish pending tasks before calling `terminatePool()` at the end of the batch.

## Examples

### Basic Examples

Check dispatch at the configured threshold with parallel execution enabled.

```ts
await initializePool();
const threshold = getComputePool().getConfig().thresholdElements;
const eligible = shouldParallelize(threshold);
await terminatePool();
eligible; // => true
```

## See Also

[`terminatePool`](../t-v/terminatePool.md), [`getComputePool`](getComputePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
