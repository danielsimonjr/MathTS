# binned_statistic_2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/binned-statistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/binned-statistic.ts)

**Surfaces:** functions export

**Usage**

```ts
binned_statistic_2d(x: NumericSequence, y: NumericSequence, values: NumericSequence | readonly (readonly number[])[], statOrOpts?: BinnedStatisticKind | BinnedStatistic2DOptions, bins?: BinnedStatistic2DOptions["bins"], range?: readonly [readonly [number, number], readonly [number, number]]): BinnedStatistic2DResult
```

**See Also:** [`binned_statistic`](binned_statistic.md) · [`binned_statistic_dd`](binned_statistic_dd.md) · [`hist`](../d-h/hist.md)
<!-- END GENERATED -->

A 2-D binned statistic over `(x, y)` coordinates (`scipy.stats.binned_statistic_2d` parity).

## Details

- Returns `{ statistic, xEdges, yEdges, binNumber }`; the statistic matrix is `[ix][iy]`, and empty bins are NaN.
- Args are `(x, y, values, stat, bins, range)` or an options object; `bins` is a count, `[nx, ny]`, shared edges, or `[xEdges, yEdges]` (default `10`), and `{ expandBinnumbers: true }` splits the flat bin index into `[binX, binY]`.

## Examples

### Basic Examples

```ts
const b = binned_statistic_2d([1, 9, 2, 1], [1, 1, 9, 9], [1, 1, 1, 1], 'mean', 2);
b.statistic; // => [[1, 1], [1, NaN]]
```

## See Also

[`binned_statistic`](binned_statistic.md) is the 1-D form.
