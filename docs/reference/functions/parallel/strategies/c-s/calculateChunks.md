# calculateChunks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/threshold.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/threshold.ts)

**Surfaces:** package root

**Usage**

```ts
calculateChunks(elementCount: number, category?: OperationCategory): number
```

**See Also:** [`dispatch`](dispatch.md) · [`shouldParallelize`](shouldParallelize.md)
<!-- END GENERATED -->

Plans the chunk count for one operation from the pool state and the category threshold.

## Details

- `calculateChunks(elementCount, category)` asks the global `thresholdDispatcher` and returns the chunk count the pool would use. A sequential decision gives 1; a parallel decision scales with the pool's live worker count.
- Categories and defaults (`DEFAULT_THRESHOLDS`): `sort` 5 000, `decomposition` 2 500, `map` 10 000, `elementwise` 50 000, `general` 50 000, `reduce` 100 000, and `matmul` 7 077 888, derived from the benchmark-tuned per-op entry in `ComputePool`.
- The parallel counts by category: CPU-bound `matmul` and `decomposition` use all workers; `elementwise` and `map` use at most twice the workers and `ceil(elementCount / 10000)`; `reduce` uses at most the workers and `ceil(elementCount / 50000)`; `sort` uses at most 8.
- A partial `ThresholdDispatcher` construction or its `setThresholds` retunes the categories for an instance; the convenience function reads the global instance only.

## Examples

### Basic Examples

```ts
// A fresh process has no initialized pool, so the decision is sequential
// and the count is 1 at every size:
calculateChunks(1000000, 'matmul'); // => 1
```

## See Also

[`dispatch`](dispatch.md) returns the full decision with its reason, and [`calculateOptimalChunks`](calculateOptimalChunks.md) chunks raw sizes without consulting the pool.
