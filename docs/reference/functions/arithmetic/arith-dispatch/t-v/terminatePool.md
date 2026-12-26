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

Terminate the shared compute pool.

## Details

- `terminatePool()` asynchronously calls `computePool.terminate()`.
- Call it when parallel work is finished so worker resources are released.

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
terminatePool.constructor.name; // => 'AsyncFunction'
```

## See Also

[`initializePool`](../a-l/initializePool.md), [`getComputePool`](../a-l/getComputePool.md), and [`shouldParallelize`](../m-s/shouldParallelize.md).
