# minSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/selection.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minSelect(arr: number[], k: i32): number[]
minSelect(a: VectorMatrix, k: number): OutputMatrix
```

**See Also:** [`maxSelect`](maxSelect.md) · [`medianSelect`](medianSelect.md) · [`quickSelect`](../q-t/quickSelect.md)
<!-- END GENERATED -->

The k smallest elements, sorted ascending.

## Details

- `minSelect(arr, k)` returns the k smallest values in ascending order from an unmodified input; a positive `k` with a NaN in the input throws.

## Examples

### Basic Examples

```ts
minSelect([3, 1, 4, 1, 5, 9, 2, 6], 3); // => [1, 1, 2]
```

## See Also

[`maxSelect`](maxSelect.md) is the mirror; [`quickSelect`](../q-t/quickSelect.md) picks a single order statistic.
