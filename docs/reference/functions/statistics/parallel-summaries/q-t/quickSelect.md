# quickSelect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/selection.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quickSelect(arrInput: ScientificVector, k: i32): f64
```

**See Also:** [`maxSelect`](../i-p/maxSelect.md) · [`medianSelect`](../i-p/medianSelect.md) · [`minSelect`](../i-p/minSelect.md)
<!-- END GENERATED -->

k-th smallest element by quickselect, O(n) average and at most O(n log n).

## Details

- `quickSelect(arr, k)` selects with the zero-based index `k` of the desired order statistic, leaving the input unmodified; the selection is the same `quickSelectInPlace` that `median` and `quantileSeq` use.
- A NaN in the input or an out-of-range `k` throws a RangeError.

## Examples

### Basic Examples

```ts
quickSelect([3, 1, 4, 1, 5, 9, 2, 6], 0); // => 1
```

## See Also

[`medianSelect`](../i-p/medianSelect.md) is the n/2 case; [`parallelStatQuantile`](../i-p/parallelStatQuantile.md) adds interpolation.
