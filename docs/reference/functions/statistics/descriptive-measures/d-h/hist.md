# hist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/binned-statistic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/binned-statistic.ts)

**Surfaces:** functions export

**Usage**

```ts
hist(intvls: number | readonly number[] | Float64Array, data: NumericSequence): HistResult
```

**See Also:** [`binned_statistic`](../a-c/binned_statistic.md) · [`binned_statistic_2d`](../a-c/binned_statistic_2d.md) · [`binned_statistic_dd`](../a-c/binned_statistic_dd.md)
<!-- END GENERATED -->

Frequency counts of a sample over intervals (`hist` parity).

## Details

- `intvls` is a positive integer bin count or an explicit edge vector; the result is `{ counts, edges, midpoints }` with `edges` one entry longer than `counts`.
- Requires non-empty numeric data.

## Examples

### Basic Examples

```ts
const h = hist(2, [1, 2, 3, 4, 5]);
h.counts; // => [2, 3]
h.midpoints; // => [2, 4]
```

## See Also

[`histcounts`](histcounts.md) is the NumPy spellings, and [`histogram`](histogram.md) the NumPy options.
