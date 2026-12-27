# grpstats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
grpstats<G extends string | number>(x: NumericSequence, group: readonly G[], whichstats?: GrpStatsSpec | readonly GrpStatsSpec[]): GrpStatsResult<G>
```

**See Also:** [`AugmentedSymmetricPolynomial`](../_-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../_-c/BiweightLocation.md) · [`BiweightMidvariance`](../_-c/BiweightMidvariance.md) · [`Counts`](../_-c/Counts.md) · [`Cumulant`](../_-c/Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](../_-c/bayes_mvs.md)
<!-- END GENERATED -->

Grouped summary statistics of a sample by label (`grpstats` parity).

## Details

- Returns `{ groups, counts, stats }`. The `groups` are the distinct labels in sorted order, and `counts` are the numbers of non-NaN observations in each.
- `whichstats` is one statistic or an array: `'mean'` (default), `'sem'`, `'numel'`, `'std'`, `'min'`, `'max'`, `'median'`, `'var'`, or a callable; a callable is keyed by its name or `fn0`, `fn1`, ....
- Every statistic skips NaN values.

## Examples

### Basic Examples

```ts
const g = grpstats([1, 2, 3, 4], ['a', 'a', 'b', 'b'], ['mean', 'max']);
g.stats.mean; // => [1.5, 3.5]
g.stats.max; // => [2, 4]
g.groups; // => ['a', 'b']
```

## See Also

[`splitapply`](../s/splitapply.md) applies a transformation per group.
