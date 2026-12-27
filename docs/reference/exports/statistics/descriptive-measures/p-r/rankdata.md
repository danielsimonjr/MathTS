# rankdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/moments.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rankdata(x: Vec, methodOrOpts?: RankDataMethod | RankDataOptions): number[]
rankdata(x: VectorMatrix, methodOrOpts?: RankDataMethod | RankDataOptions): OutputMatrix
```

**See Also:** [`centralMoment`](../_-c/centralMoment.md) · [`kurtosis`](../i-l/kurtosis.md) · [`moment`](../m-o/moment.md) · [`skewness`](../s/skewness.md)
<!-- END GENERATED -->

Ranks of the data with tie handling (`scipy.stats.rankdata` parity).

## Details

- Methods: `'average'` (default), `'min'`, `'max'`, `'dense'`, and `'ordinal'`.
- `nanPolicy`/`nan_policy` is `'propagate'` (default), `'omit'` (NaN positions stay NaN, ranks shift), or `'raise'`.
- Input may be a vector or a matrix (matching-shaped ranks).

## Examples

### Basic Examples

```ts
rankdata([3, 1, 2, 1]); // => [4, 1.5, 3, 1.5]
rankdata([3, 1, 2, 1], 'dense'); // => [3, 1, 2, 1]
rankdata([3, 1, 2, 1], { method: 'min' }); // => [4, 1, 3, 1]
```

## See Also

[`spearman`](../s/spearman.md) and [`tiecorrect`](../t-v/tiecorrect.md) build on these ranks.
