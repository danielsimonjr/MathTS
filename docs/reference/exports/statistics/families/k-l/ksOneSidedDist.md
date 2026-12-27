# ksOneSidedDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/kolmogorov-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/kolmogorov-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
ksOneSidedDist(n: number): Distribution
```

**See Also:** [`kolmogorovDist`](kolmogorovDist.md) · [`ksTwoSidedDist`](ksTwoSidedDist.md)
<!-- END GENERATED -->

Distribution of the one-sided Kolmogorov–Smirnov statistic `D_n+`.

## Details

- `n` is the sample size; the law is on `[0, 1]`.
- The survival function is the exact sum of Birnbaum and Tingey.

## Examples

### Basic Examples

```ts
ksOneSidedDist(1).cdf(0.25); // => 0.25
```

## See Also

[`ksTwoSidedDist`](../k-l/ksTwoSidedDist.md), [`kolmogorovDist`](../k-l/kolmogorovDist.md), [`kolmogorovSmirnovTest`](../../tests-of-significance/a-p/kolmogorovSmirnovTest.md), and [`andersonDarlingTest`](../../tests-of-significance/a-p/andersonDarlingTest.md).
