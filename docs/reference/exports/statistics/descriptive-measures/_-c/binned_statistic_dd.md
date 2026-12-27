# binned_statistic_dd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/binned-statistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/binned-statistic.ts)

**Surfaces:** functions export

**Usage**

```ts
binned_statistic_dd(sample: readonly (readonly number[])[], values: NumericSequence | readonly (readonly number[])[], statOrOpts?: BinnedStatisticKind | BinnedStatisticDDOptions, bins?: BinnedStatisticDDOptions["bins"], range?: readonly (readonly [number, number] | null | undefined)[]): BinnedStatisticDDResult
```

**See Also:** [`binned_statistic`](binned_statistic.md) · [`binned_statistic_2d`](binned_statistic_2d.md) · [`hist`](../d-h/hist.md)
<!-- END GENERATED -->

An N-D binned statistic over multi-dimensional samples (`scipy.stats.binned_statistic_dd` parity).

## Details

- `sample` holds one multi-dimensional point per row; returns `{ statistic, shape, binEdges, binNumber }` with the statistic flattened row-major and empty bins NaN.
- `bins` is a count, per-dimension counts, or per-dimension edge arrays (default `10`); `{ range }` sets per-dimension `[min, max]` pairs; `{ expandBinnumbers: true }` returns per-dimension indices.

## Examples

### Basic Examples

```ts
const b = binned_statistic_dd(
  [
    [1, 9, 2, 1],
    [1, 1, 9, 9],
  ],
  [1, 1, 1, 1],
  'mean',
  2
);
b.statistic; // => [1, 1, 1, NaN]
b.shape; // => [2, 2]
```

## See Also

[`binned_statistic_2d`](binned_statistic_2d.md) is the 2-D form.
