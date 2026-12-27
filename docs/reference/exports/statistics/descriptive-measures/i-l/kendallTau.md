# kendallTau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
kendallTau(x: Vec | VectorMatrix, y: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](iqr.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Kendall's τ-b rank correlation of two paired samples.

## Details

- τ = (P − Q)/√((n0 − n1)(n0 − n2)), as `scipy.stats.kendalltau` variant `'b'`. P and Q are the concordant and discordant pair counts; n0 = n(n−1)/2 and n1, n2 are the tie-pair counts in x and y.
- Ties enter the denominator, so the coefficient holds in [−1, 1] with ties.
- A NaN in either input, fewer than two pairs, or a zero denominator (a constant vector) returns `NaN`.
- Inputs of unequal length throw.

## Examples

### Basic Examples

```ts
kendallTau([1, 2, 3, 4, 5], [2, 1, 4, 3, 5]); // => 0.6
kendallTau([1, 2, 3, 4, 5], [1, 2, 3, 4, 5]); // => 1
```

## See Also

[`spearman`](../s/spearman.md) is the rank-Pearson cousin.
