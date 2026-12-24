# isoutlier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
isoutlier(x: NumericVec, method?: OutlierMethod, opts?: OutlierOptions): boolean[]
isoutlier(x: readonly (readonly number[])[], method?: OutlierMethod, opts?: OutlierOptions): boolean[][]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](ischange.md) · [`islocalmax`](islocalmax.md) · [`islocalmax2`](islocalmax2.md) · [`islocalmin`](islocalmin.md) · [`islocalmin2`](islocalmin2.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Flag the outliers of a sample (`isoutlier` parity).

## Details

- Methods: `'median'` (default, > 3 scaled MAD from the median), `'mean'` (> 3 sample std), `'quartiles'` (outside `Q1 − 1.5·IQR` to `Q3 + 1.5·IQR`), `'grubbs'` and `'gesd'` (tests at significance `alpha`, default `0.05`), `'percentiles'` (outside `[P_lo, P_hi]`), and `'movmedian'`/`'movmean'` (sliding window, needs `{ window }`).
- `{ thresholdFactor }` scales the median/mean/moving cutoffs; `{ percentiles }` sets the `'percentiles'` thresholds; `{ maxNumOutliers }` caps `'gesd'` (default `ceil(0.1·n)`); `{ dim }` reduces a 2D input.
- NaN entries never count as outliers and do not enter the thresholds.

## Examples

### Basic Examples

```ts
isoutlier([1, 2, 3, 100]); // => [false, false, false, true]
isoutlier([1, 2, 3, 100], 'quartiles'); // => [false, false, false, true]
```

## See Also

[`filloutliers`](../d-h/filloutliers.md) replaces them and [`rmoutliers`](../p-r/rmoutliers.md) removes them.
