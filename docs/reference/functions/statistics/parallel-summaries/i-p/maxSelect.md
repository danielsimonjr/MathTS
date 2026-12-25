# maxSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/selection.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
maxSelect(arr: number[], k: i32): number[]
maxSelect(a: VectorMatrix, k: number): OutputMatrix
```

**See Also:** [`medianSelect`](medianSelect.md) · [`minSelect`](minSelect.md) · [`quickSelect`](../q-t/quickSelect.md)
<!-- END GENERATED -->

The k largest elements, sorted descending.

## Details

- `maxSelect(arr, k)` returns the k largest values in descending order from an unmodified input; a positive `k` with a NaN in the input throws.

## Examples

### Basic Examples

```ts
maxSelect([3, 1, 4, 1, 5, 9, 2, 6], 3); // => [9, 6, 5]
```

## See Also

[`minSelect`](minSelect.md) is the mirror; [`quickSelect`](../q-t/quickSelect.md) picks a single order statistic.
