# islocalmax2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
islocalmax2(A: readonly (readonly number[])[], opts?: LocalExtrema2Options): boolean[][]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](ischange.md) · [`islocalmax`](islocalmax.md) · [`islocalmin`](islocalmin.md) · [`islocalmin2`](islocalmin2.md) · [`isoutlier`](isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Flag the local maxima of a 2-D matrix (`islocalmax2` parity).

## Details

- An interior cell is a peak when it is greater than its neighbors in every direction; a flat plateau marks by `{ flatSelection }` (`'center'` default, `'first'`, `'last'`, `'all'`).
- `{ prominenceWindow }` and `{ minProminence }` bound the prominence search.
- The mask has the shape of the input.

## Examples

### Basic Examples

```ts
islocalmax2([
  [1, 1, 1],
  [1, 5, 1],
  [1, 1, 1],
]); // => [[false, false, false], [false, true, false], [false, false, false]]
```

## See Also

[`islocalmin2`](islocalmin2.md) flags the basins.
