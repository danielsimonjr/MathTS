# spearmanRankTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
spearmanRankTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: SpearmanRhoOptions): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-n/blomqvistBetaTest.md) · [`chatterjeexi`](../a-n/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-n/hoeffdingDTest.md) · [`multiscaleGraphcorr`](../a-n/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md)
<!-- END GENERATED -->

Spearman rank-correlation test (the Wolfram name).

## Details

- `spearmanRankTest(x, y, opts?)` returns the rank coefficient and the p-value of the independence test.

## Examples

### Basic Examples

```ts
spearmanRankTest([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]).statistic; // => 1
```

## See Also

{spearmanrho@correlation-measures} carries the method option.
