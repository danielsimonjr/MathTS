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

Check whether an element count exceeds the pool's parallel threshold.

## Details

- `shouldParallelize(elementCount)` delegates to `computePool.shouldParallelize`.
- The result depends on the pool configuration and the size of the input.

## Examples

### Basic Examples

```ts
shouldParallelize(1); // => false
shouldParallelize(100000000); // => true
```

### Scope

```ts
typeof shouldParallelize(1000); // => 'boolean'
```

### Properties & Relations

```ts
shouldParallelize(1) === false; // => true
```

## See Also

[`initializePool`](../a-l/initializePool.md), [`getComputePool`](../a-l/getComputePool.md), and [`terminatePool`](../t-v/terminatePool.md).
