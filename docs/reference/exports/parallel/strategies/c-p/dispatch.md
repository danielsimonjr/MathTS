# dispatch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/strategies/threshold.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/strategies/threshold.ts)

**Surfaces:** package root

**Usage**

```ts
dispatch(elementCount: number, category?: OperationCategory): DispatchResult
```

**See Also:** [`calculateChunks`](calculateChunks.md)
<!-- END GENERATED -->

Choose between parallel and sequential execution for a batch.

## Details

The decision depends on the operation category, configured threshold and pool availability. Inspect `reason` to explain the choice. This call schedules no work.

## Examples

### Basic Examples

```ts
dispatch(2).mode; // => 'sequential'
dispatch(8, 'map').elementCount; // => 8
```
