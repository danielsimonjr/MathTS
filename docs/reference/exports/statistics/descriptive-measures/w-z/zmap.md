# zmap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
zmap(scores: number, compare: DescriptiveVector, ddof?: number, opts?: ZMapOptions): number
zmap(scores: DescriptiveVector, compare: DescriptiveVector, ddof?: number, opts?: ZMapOptions): number[]
```

**See Also:** [`TrimmedVariance`](../t-v/TrimmedVariance.md) · [`WinsorizedMean`](WinsorizedMean.md) · [`WinsorizedVariance`](WinsorizedVariance.md) · [`tiecorrect`](../t-v/tiecorrect.md) · [`tmax`](../t-v/tmax.md) · [`tmean`](../t-v/tmean.md) · [`tmin`](../t-v/tmin.md) · [`trim1`](../t-v/trim1.md)
<!-- END GENERATED -->

Z-scores of new scores standardized against a comparison sample (`scipy.stats.zmap` parity).

## Details

- Computes `(score − mean(compare))/std(compare)` with `ddof = 0` default.
- `scores` accepts a scalar (scalar result) or a vector (array result).
- `nanPolicy` is `'propagate'` (default), `'omit'`, or `'raise'`.

## Examples

### Basic Examples

```ts
zmap(6, [1, 2, 3, 4, 5]); // => 2.1213203435596424
zmap([1, 6], [2, 4, 6, 8]); // => [-1.7888543819998317, 0.4472135954999579]
```

## See Also

[`zscore`](zscore.md) standardizes the sample itself.
