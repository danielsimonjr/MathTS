# binned_statistic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/binned-statistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/binned-statistic.ts)

**Surfaces:** functions export

**Usage**

```ts
binned_statistic(x: NumericSequence, values: NumericSequence | readonly (readonly number[])[], statOrOpts?: BinnedStatisticKind | BinnedStatisticOptions, bins?: number | readonly number[], range?: readonly [number, number]): BinnedStatisticResult
```

**See Also:** [`binned_statistic_2d`](binned_statistic_2d.md) · [`binned_statistic_dd`](binned_statistic_dd.md) · [`hist`](../d-h/hist.md)
<!-- END GENERATED -->

A 1-D binned statistic over sample coordinates (`scipy.stats.binned_statistic` parity).

## Details

- Returns `{ statistic, binEdges, binNumber }`; `binNumber` is the 1-based bin of each sample, `0` below the first edge and `nbins + 1` above the last.
- The statistic is `'mean'` (default), `'std'`, `'median'`, `'count'`, `'sum'`, `'min'`, `'max'`, or a callable; `values` is aggregated per bin (pass `0` or the coordinates themselves for `'count'`).
- `bins` is an equal-width count (default `10`) or an explicit edge vector; `range` overrides the `[min, max]`.

## Examples

### Basic Examples

```ts
const b = binned_statistic([1, 2, 3, 4, 5], [1, 1, 2, 2, 3], { bins: [0, 3, 6] });
b.statistic; // => [1, 2.3333333333333335]
b.binNumber; // => [1, 1, 2, 2, 2]
```

### Scope

```ts
binned_statistic([1, 2, 3, 4, 5], [9, 9, 9, 9, 9], { bins: [0, 3, 6], statistic: 'count' })
  .statistic;
// => [2, 3]
```

## See Also

[`binned_statistic_2d`](binned_statistic_2d.md) and [`histcounts`](../d-h/histcounts.md).
