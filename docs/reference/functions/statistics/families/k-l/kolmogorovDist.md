# kolmogorovDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/kolmogorov-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/kolmogorov-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
kolmogorovDist(): Distribution
```

**See Also:** [`ksOneSidedDist`](ksOneSidedDist.md) · [`ksTwoSidedDist`](ksTwoSidedDist.md)
<!-- END GENERATED -->

Kolmogorov distribution, the limit law of `sqrt(n) D_n`.

## Details

- This is the limiting null distribution for the two-sided, one-sample Kolmogorov–Smirnov statistic against a fully specified continuous CDF. Its survival function is `2 sum (-1)^(k-1) exp(-2 k^2 x^2)` for positive `x`.

## Examples

### Basic Examples

```ts
kolmogorovDist().isf(0.05); // => 1.3580986393225507
kolmogorovDist().mean; // => 0.8687311606361585
```

## See Also

[`ksTwoSidedDist`](../k-l/ksTwoSidedDist.md), [`ksOneSidedDist`](../k-l/ksOneSidedDist.md), [`kolmogorovSmirnovTest`](../../tests-of-significance/a-p/kolmogorovSmirnovTest.md), and [`andersonDarlingTest`](../../tests-of-significance/a-p/andersonDarlingTest.md).
