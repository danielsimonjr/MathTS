# histcounts2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/hist-detrend-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/hist-detrend-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
histcounts2(x: Vec | VectorMatrix, y: Vec | VectorMatrix, nbinsOrXEdgesOrOpts?: number | readonly number[] | HistCounts2Options, yEdgesOrOpts?: readonly number[] | HistCounts2Options, opts?: HistCounts2Options): HistCounts2Result
```

**See Also:** [`histcounts`](histcounts.md)
<!-- END GENERATED -->

Two-dimensional bin counts of `(x, y)` pairs (`histcounts2` parity).

## Details

- Returns `{ counts, xEdges, yEdges, ... }` with the count matrix indexed `[ix][iy]`.
- Bins follow the same extended options as [`histcounts`](histcounts.md).

## Examples

### Basic Examples

```ts
histcounts2([1, 9, 2, 1], [1, 1, 9, 9], 2).counts; // => [[1, 2], [1, 0]]
```

## See Also

[`histcounts`](histcounts.md) is the 1-D form, and [`binned_statistic_2d`](../a-c/binned_statistic_2d.md) aggregates values per bin.
