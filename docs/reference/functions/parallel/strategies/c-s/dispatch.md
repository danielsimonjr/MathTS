# dispatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/threshold.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/threshold.ts)

**Surfaces:** package root

**Usage**

```ts
dispatch(elementCount: number, category?: OperationCategory): DispatchResult
```

**See Also:** [`calculateChunks`](calculateChunks.md) · [`shouldParallelize`](shouldParallelize.md)
<!-- END GENERATED -->

Reports the parallel-versus-sequential decision for one operation, with its reason.

## Details

- `dispatch(elementCount, category)` asks the global `thresholdDispatcher` and returns a `DispatchResult`: `mode` (`'parallel'` or `'sequential'`), `reason`, `threshold` and `elementCount`.
- The pool is consulted before the size: an uninitialized pool gives mode `'sequential'` with reason `'Worker pool not initialized'`, a disabled one `'Parallel processing disabled'`. Past those, size decides: `elementCount < threshold` is sequential, at or above it is parallel.
- Categories and defaults (`DEFAULT_THRESHOLDS`): `sort` 5 000, `decomposition` 2 500, `map` 10 000, `elementwise` 50 000, `general` 50 000, `reduce` 100 000, and `matmul` 7 077 888, the benchmark-tuned per-op matmul entry.
- The category is `'general'` when omitted, so an unqualified call runs against the 50 000 default.

## Examples

### Basic Examples

```ts
dispatch(1000, 'sort').threshold; // => 5000
dispatch(1000, 'sort').elementCount; // => 1000
dispatch(50000, 'sort').mode; // => 'sequential'
```

## See Also

[`shouldParallelize`](shouldParallelize.md) is the boolean form of the same decision, and [`calculateChunks`](calculateChunks.md) turns it into a chunk count.
