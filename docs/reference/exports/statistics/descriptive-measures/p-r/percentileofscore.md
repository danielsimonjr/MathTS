# percentileofscore

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/quantile-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/quantile-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
percentileofscore(a: NumericSequence, score: number, kindOrOpts?: PercentileOfScoreKind | PercentileOfScoreOptions, opts?: PercentileOfScoreOptions): number
percentileofscore(a: NumericSequence, score: readonly number[] | Float64Array, kindOrOpts?: PercentileOfScoreKind | PercentileOfScoreOptions, opts?: PercentileOfScoreOptions): number[]
```

**See Also:** [`InterquartileRange`](../i-l/InterquartileRange.md) · [`Quartiles`](Quartiles.md) · [`median_abs_deviation`](../m-o/median_abs_deviation.md) · [`prctile`](prctile.md) · [`quantile`](quantile.md) · [`trimmean`](../t-v/trimmean.md) · [`wolframQuantile`](../w-z/wolframQuantile.md)
<!-- END GENERATED -->

Percentile rank of a score within a sample (`scipy.stats.percentileofscore` parity).

## Details

- `kind` selects the definition: `'rank'` (default), `'weak'` (≤ score), `'strict'` (< score), or `'mean'` (average of weak and strict).
- `score` accepts a scalar (scalar result) or an array (array result).
- `nanPolicy`/`nan_policy` is `'propagate'` (default), `'omit'`, or `'raise'`.

## Examples

### Basic Examples

```ts
percentileofscore([1, 2, 3, 4, 5], 3); // => 60
percentileofscore([1, 2, 3, 4, 5], 3, 'strict'); // => 40
percentileofscore([1, 2, 3, 4, 5], 3, 'mean'); // => 50
```

## See Also

[`prctile`](prctile.md) inverts the map, and [`scoreatpercentile`](../s/scoreatpercentile.md) is its SciPy twin.
