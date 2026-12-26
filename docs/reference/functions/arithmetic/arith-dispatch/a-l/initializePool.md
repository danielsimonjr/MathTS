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

Initialize the shared compute pool.

## Details

- `initializePool()` asynchronously calls `computePool.initialize()` and resolves when the pool is ready.
- Call it before using parallel operations that require workers.

## Examples

### Basic Examples

```ts
await initializePool();
await terminatePool();
```

### Scope

```ts
const pool = getComputePool();
pool !== undefined; // => true
```

### Properties & Relations

```ts
initializePool.constructor.name; // => 'AsyncFunction'
```

## See Also

[`terminatePool`](../t-v/terminatePool.md), [`getComputePool`](getComputePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
