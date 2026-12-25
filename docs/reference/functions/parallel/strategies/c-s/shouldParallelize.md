# shouldParallelize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/threshold.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/threshold.ts)

**Surfaces:** package root

**Usage**

```ts
shouldParallelize(elementCount: number, category?: OperationCategory): boolean
```

**See Also:** [`calculateChunks`](calculateChunks.md) · [`dispatch`](dispatch.md)
<!-- END GENERATED -->

Decides whether one operation parallelizes, from the pool state and the category threshold.

## Details

- `shouldParallelize(elementCount, category)` is the boolean form of [`dispatch`](dispatch.md): the decision mode is `'parallel'` exactly when this returns true.
- The pool is consulted before the size: an uninitialized or disabled pool returns false at every size, so a fresh process returns false even above a threshold. With a ready pool, size decides: the count is at or above the category's entry in the `DEFAULT_THRESHOLDS` table (`sort` 5 000, `decomposition` 2 500, `map` 10 000, `elementwise` 50 000, `general` 50 000, `reduce` 100 000, `matmul` 7 077 888).
- The category is `'general'` when omitted. The global `thresholdDispatcher` runs the check for the convenience function; a `ThresholdDispatcher` instance runs it for its own threshold table and pool.
- The name is shared with the typed-dispatch variant of the same decision recorded under the arithmetic package; this one reads the parallel package's `DEFAULT_THRESHOLDS`.

## Examples

### Basic Examples

```ts
// A fresh process has no initialized pool, so the answer is false at every size:
shouldParallelize(100); // => false
```

## See Also

[`dispatch`](dispatch.md) carries the reason, and [`calculateChunks`](calculateChunks.md) turns a parallel decision into a chunk count.
