# blomqvistBetaTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
blomqvistBetaTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: BlomqvistBetaOptions): AssociationTestResult
```

**See Also:** [`chatterjeexi`](chatterjeexi.md) · [`goodmanKruskalGammaTest`](goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](hoeffdingDTest.md) · [`multiscaleGraphcorr`](multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](../p-x/pearsonCorrelationTest.md) · [`pointbiserialr`](../p-x/pointbiserialr.md) · [`somersd`](../p-x/somersd.md) · [`spearmanRankTest`](../p-x/spearmanRankTest.md)
<!-- END GENERATED -->

Blomqvist's medial correlation and its exact binomial test of independence.

## Details

- Points strictly in quadrants I and III about `(median(x), median(y))` are concordant, points in II and IV discordant, and `beta = (n1 - n2) / (n1 + n2)`; the p-value is the exact binomial one.
- `alternative` shapes the tail, and NaN input gives NaN.

## Examples

### Basic Examples

```ts
blomqvistBetaTest([1, 2, 3, 4, 5], [2, 4, 1, 5, 3]); // => { statistic: 0.3333333333333333, pValue: 1 }
```

## See Also

{BlomqvistBeta@correlation-measures} is the coefficient alone; {kendalltau@correlation-measures} counts every pair.
