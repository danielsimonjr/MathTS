# filloutliers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
filloutliers(x: NumericVec, fillMethod: FillOutliersMethod, findMethod?: OutlierMethod, opts?: OutlierOptions): number[]
filloutliers(x: readonly (readonly number[])[], fillMethod: FillOutliersMethod, findMethod?: OutlierMethod, opts?: OutlierOptions): number[][]
```

**See Also:** [`ischange`](../i-l/ischange.md) · [`islocalmax`](../i-l/islocalmax.md) · [`islocalmax2`](../i-l/islocalmax2.md) · [`islocalmin`](../i-l/islocalmin.md) · [`islocalmin2`](../i-l/islocalmin2.md) · [`isoutlier`](../i-l/isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Replace detected outliers of a sample with a fill value (`filloutliers` parity).

## Details

- The fill method is `'center'` (the detection center statistic), `'clip'` (the fence value), a numeric constant, or any linear-interpolation fill method of the [`fillmissing`](fillmissing.md) family.
- The detection method is any [`isoutlier`](../i-l/isoutlier.md) method (default `'median'`), with the same `{ thresholdFactor, percentiles, window, dim }` options.

## Examples

### Basic Examples

```ts
filloutliers([1, 2, 3, 100], 'center'); // => [1, 2, 3, 2.5]
filloutliers([1, 2, 3, 100], 'clip'); // => [1, 2, 3, 6.947806655516806]
```

## See Also

[`isoutlier`](../i-l/isoutlier.md) flags without replacing, and [`rmoutliers`](../p-r/rmoutliers.md) drops instead.
