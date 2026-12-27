# islocalmin2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/outliers-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/outliers-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
islocalmin2(A: readonly (readonly number[])[], opts?: LocalExtrema2Options): boolean[][]
```

**See Also:** [`filloutliers`](../d-h/filloutliers.md) · [`ischange`](ischange.md) · [`islocalmax`](islocalmax.md) · [`islocalmax2`](islocalmax2.md) · [`islocalmin`](islocalmin.md) · [`isoutlier`](isoutlier.md) · [`rmoutliers`](../p-r/rmoutliers.md)
<!-- END GENERATED -->

Flag the local minima of a 2-D matrix (`islocalmin2` parity).

## Details

- A cell is a valley when it is less than its neighbors in every direction, with flat plateaus marked by `{ flatSelection }`.
- The options match [`islocalmax2`](islocalmax2.md).

## Examples

### Basic Examples

```ts
islocalmin2([
  [5, 5, 5],
  [5, 0, 5],
  [5, 5, 5],
]); // => [[false, false, false], [false, true, false], [false, false, false]]
```

## See Also

[`islocalmax2`](islocalmax2.md).
