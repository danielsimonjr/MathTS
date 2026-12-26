# shouldParallelize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/pool-lifecycle.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/pool-lifecycle.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
shouldParallelize(elementCount: i32): boolean
```

**See Also:** [`getComputePool`](../a-l/getComputePool.md) · [`initializePool`](../a-l/initializePool.md) · [`terminatePool`](../t-v/terminatePool.md)
<!-- END GENERATED -->

Check whether the shared pool can dispatch a task of the given size.

## Details

- This one-argument check uses the global `thresholdElements` setting. A positive count at or above that threshold is eligible when the pool is enabled, active and outside deterministic mode.
- This check reports eligibility. It does not submit a task or start workers.

## Examples

### Basic Examples

Compare the two sides of the threshold with parallel execution enabled.

```ts
await initializePool();
const n = getComputePool().getConfig().thresholdElements;
const decisions = [shouldParallelize(n - 1), shouldParallelize(n)];
await terminatePool();
decisions; // => [false, true]
```

## See Also

[`initializePool`](../a-l/initializePool.md), [`getComputePool`](../a-l/getComputePool.md), and [`terminatePool`](../t-v/terminatePool.md).
