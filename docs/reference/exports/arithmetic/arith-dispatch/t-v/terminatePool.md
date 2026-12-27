# terminatePool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/pool-lifecycle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/pool-lifecycle.ts)

**Surfaces:** functions export

**Usage**

```ts
function terminatePool(): Promise<void>;
```

**See Also:** [`getComputePool`](../a-l/getComputePool.md) · [`initializePool`](../a-l/initializePool.md) · [`shouldParallelize`](../m-s/shouldParallelize.md)
<!-- END GENERATED -->

Shut down the shared compute pool after the last task finishes.

## Details

- Await `terminatePool()` to release workers. The pool stops accepting parallel dispatch until you call `initializePool()` again.
- All callers share the pool. Shutting it down after each individual operation also affects other callers.

## Examples

### Basic Examples

```ts
await initializePool();
const pool = getComputePool();
await terminatePool();
pool.stats().totalWorkers; // => 0
shouldParallelize(pool.getConfig().thresholdElements); // => false
```

## See Also

[`initializePool`](../a-l/initializePool.md), [`getComputePool`](../a-l/getComputePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
