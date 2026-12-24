# islocalmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
islocalmin(x: NumericVec, opts?: LocalExtremaOptions): boolean[]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](ischange.md) · [`islocalmax`](islocalmax.md) · [`islocalmax2`](islocalmax2.md) · [`islocalmin2`](islocalmin2.md) · [`isoutlier`](isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Flag the local minima (valleys) of a 1-D series (`islocalmin` parity).

## Details

- A valley is an entry less than its neighbors, with one-element boundaries local extrema.
- The options match [`islocalmax`](islocalmax.md): `{ flatSelection, minProminence, prominenceWindow, minSeparation, maxNumExtrema, samplePoints }`.

## Examples

### Basic Examples

```ts
islocalmin([1, 5, 2, 8, 3]); // => [false, false, true, false, false]
```

## See Also

[`islocalmax`](islocalmax.md).
