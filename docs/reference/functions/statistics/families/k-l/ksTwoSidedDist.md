# ksTwoSidedDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/kolmogorov-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/kolmogorov-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
ksTwoSidedDist(n: number): Distribution
```

**See Also:** [`kolmogorovDist`](kolmogorovDist.md) · [`ksOneSidedDist`](ksOneSidedDist.md)
<!-- END GENERATED -->

Distribution of the two-sided Kolmogorov–Smirnov statistic `D_n`.

## Details

- `n` is the sample size; the law is on `[1/(2n), 1]`.
- The distribution function follows Simard and L'Ecuyer (2011).

## Examples

### Basic Examples

```ts
ksTwoSidedDist(1).cdf(0.75); // => 0.5
```

## See Also

[`ksOneSidedDist`](../k-l/ksOneSidedDist.md), [`kolmogorovDist`](../k-l/kolmogorovDist.md), [`kolmogorovSmirnovTest`](../../tests-of-significance/a-p/kolmogorovSmirnovTest.md), and [`kolmogorovSmirnov2Test`](../../tests-of-significance/a-p/kolmogorovSmirnov2Test.md).
