# tiecorrect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tiecorrect(rankvals: DescriptiveVector): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Tie correction factor for rank-based tests (`scipy.stats.tiecorrect` parity).

## Details

- Computes `1 − Σ(t³ − t)/(n³ − n)` over the tie groups of the input, so no ties give 1 and all-identical values give 0.
- Fewer than two values return 1.
- Accepts ranks or raw values.

## Examples

### Basic Examples

```ts
tiecorrect([1, 2, 2, 3, 3, 3]); // => 0.8571428571428572
tiecorrect([1, 2, 3, 4, 5, 6]); // => 1
```

## See Also

[`rankdata`](../p-r/rankdata.md) and [`spearman`](../s/spearman.md) use the same tie handling.
