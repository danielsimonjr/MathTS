# rmoutliers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
rmoutliers(x: NumericVec, method?: OutlierMethod, opts?: RemoveOutliersOptions): number[]
rmoutliers(x: readonly (readonly number[])[], method?: OutlierMethod, opts?: RemoveOutliersOptions): number[][]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](../i-l/ischange.md) · [`islocalmax`](../i-l/islocalmax.md) · [`islocalmax2`](../i-l/islocalmax2.md) · [`islocalmin`](../i-l/islocalmin.md) · [`islocalmin2`](../i-l/islocalmin2.md) · [`isoutlier`](../i-l/isoutlier.md)
<!-- END GENERATED -->

Remove outliers from a sample (`rmoutliers` parity).

## Details

- From a vector it drops the entries that [`isoutlier`](../i-l/isoutlier.md) flags; from a 2-D matrix it removes whole rows or columns (by `dim`) holding at least `{ minNumOutliers: 1 }` outliers.
- The detection method and options are those of [`isoutlier`](../i-l/isoutlier.md).

## Examples

### Basic Examples

```ts
rmoutliers([1, 2, 3, 100]); // => [1, 2, 3]
```

## See Also

[`filloutliers`](../d-h/filloutliers.md) keeps the positions instead.
