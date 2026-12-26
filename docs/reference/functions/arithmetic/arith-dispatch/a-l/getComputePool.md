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

```ts
getComputePool() !== undefined; // => true
```

### Scope

```ts
typeof getComputePool().shouldParallelize; // => 'function'
```

### Properties & Relations

```ts
getComputePool() === getComputePool(); // => true
```

## See Also

[`initializePool`](initializePool.md), [`terminatePool`](../t-v/terminatePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
