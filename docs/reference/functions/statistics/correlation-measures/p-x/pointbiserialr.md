# pointbiserialr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
pointbiserialr(x: Vec | readonly boolean[] | VectorMatrix, y: Vec | VectorMatrix): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-n/blomqvistBetaTest.md) · [`chatterjeexi`](../a-n/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-n/hoeffdingDTest.md) · [`multiscaleGraphcorr`](../a-n/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`somersd`](somersd.md) · [`spearmanRankTest`](spearmanRankTest.md)
<!-- END GENERATED -->

Point-biserial correlation of a binary variable with a continuous one.

## Details

- `pointbiserialr(x, y)` takes the binary values as booleans or as two distinct numeric values; the result is the Pearson form `{ statistic, pValue }`.

## Examples

### Basic Examples

```ts
pointbiserialr([0, 1, 0, 1, 1], [1, 3, 2, 4, 5]); // => { statistic: 0.8660254037844388, pValue: 0.05766888562243722 }
```

## See Also

{pearsonr@correlation-measures} generalizes to numeric variables.
