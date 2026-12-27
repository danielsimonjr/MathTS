# getComputePool

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/pool-lifecycle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/pool-lifecycle.ts)

**Surfaces:** functions export

**Usage**

```ts
getComputePool(): ComputePool
```

**See Also:** [`initializePool`](initializePool.md) · [`shouldParallelize`](../m-s/shouldParallelize.md) · [`terminatePool`](../t-v/terminatePool.md)
<!-- END GENERATED -->

Return the shared `ComputePool` instance.

## Details

- `getComputePool()` returns the `computePool` object from `@danielsimonjr/mathts-parallel`.
- The returned pool is the same instance that `initializePool` and `shouldParallelize` use.

## Examples

### Basic Examples

Read the threshold from the shared pool and compare both dispatch checks.

```ts
const pool = getComputePool();
const n = pool.getConfig().thresholdElements;
pool.shouldParallelize(n) === shouldParallelize(n); // => true
pool === getComputePool(); // => true
```

## See Also

[`initializePool`](initializePool.md), [`terminatePool`](../t-v/terminatePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
