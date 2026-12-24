# islocalmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
islocalmax(x: NumericVec, opts?: LocalExtremaOptions): boolean[]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](ischange.md) · [`islocalmax2`](islocalmax2.md) · [`islocalmin`](islocalmin.md) · [`islocalmin2`](islocalmin2.md) · [`isoutlier`](isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Flag the local maxima (peaks) of a 1-D series (`islocalmax` parity).

## Details

- A peak is an entry greater than its neighbors, with one-element boundaries local extrema.
- `{ flatSelection }` picks which entries of a flat plateau to mark (`'center'` default, `'first'`, `'last'`, `'all'`).
- `{ minProminence }` requires a topographic prominence, over `{ prominenceWindow }` when given; `{ minSeparation }` and `{ maxNumExtrema }` thin the peaks by distance and rank; `{ samplePoints }` sets the separation units.

## Examples

### Basic Examples

```ts
islocalmax([1, 5, 2, 8, 3]); // => [false, true, false, true, false]
```

## See Also

[`islocalmin`](islocalmin.md) is the valley flag.
