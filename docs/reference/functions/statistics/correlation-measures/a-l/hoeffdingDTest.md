# hoeffdingDTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
hoeffdingDTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](blomqvistBetaTest.md) · [`chatterjeexi`](chatterjeexi.md) · [`goodmanKruskalGammaTest`](goodmanKruskalGammaTest.md) · [`multiscaleGraphcorr`](../m-w/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](../m-w/pearsonCorrelationTest.md) · [`pointbiserialr`](../m-w/pointbiserialr.md) · [`somersd`](../m-w/somersd.md) · [`spearmanRankTest`](../m-w/spearmanRankTest.md)
<!-- END GENERATED -->

Hoeffding's D test of independence, which finds non-monotonic dependence.

## Details

- `hoeffdingDTest(x, y)` needs at least 5 observations; the statistic lies in [-0.5, 1] and the p-value is exact for small n.

## Examples

### Basic Examples

```ts
hoeffdingDTest([1, 2, 3, 4, 5, 6, 7, 8], [1, 3, 2, 5, 4, 7, 6, 8]); // => { statistic: 0.32142857142857145, pValue: 1.134100284870309e-15 }
```

## See Also

[`HoeffdingD`](HoeffdingD.md) is the statistic alone; [`pearsonCorrelationTest`](../m-w/pearsonCorrelationTest.md) is the linear form.
