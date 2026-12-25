# kruskalWallis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/hypothesis-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/hypothesis-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
kruskalWallis(...groups: (Vec | VectorMatrix)[]): KruskalResult
```

**See Also:** [`fTest`](fTest.md) · [`fisherExact`](fisherExact.md) · [`jarqueBera`](jarqueBera.md) · [`signedRankTest`](../r-w/signedRankTest.md) · [`studentizedRangeCDF`](../r-w/studentizedRangeCDF.md) · [`studentizedRangeQuantile`](../r-w/studentizedRangeQuantile.md) · [`tukeyHSD`](../r-w/tukeyHSD.md) · [`wilcoxon`](../r-w/wilcoxon.md)
<!-- END GENERATED -->

Kruskal-Wallis H-test: nonparametric one-way ANOVA on ranks.

## Details

- `kruskalWallis(...groups)` pools all groups, ranks them (average ranks for ties), computes the tie-corrected `H = (12 / (N(N + 1))) * sum(R_j^2 / n_j) - 3(N + 1)` divided by the tie correction, and reports its chi-squared`(k - 1)` p-value.
- The result is `{ statistic, pValue, df }` with `df = groups - 1`; at least two non-empty groups are required.
- A `NaN` inside the pooled data returns `NaN` for the statistic and p-value rather than throwing.

## Examples

### Basic Examples

```ts
const r = kruskalWallis([1, 2, 3], [5, 6, 7]);
[Math.round(r.statistic * 1e12) / 1e12, r.df]; // => [3.857142857143, 1]
r.pValue; // => 0.04953461343562683
```

## See Also

[`conoverTest`](../a-e/conoverTest.md) and [`fligner`](fligner.md) compare scale instead of location.
