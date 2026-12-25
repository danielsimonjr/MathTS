# weightedtau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
weightedtau(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: WeightedTauOptions): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-l/blomqvistBetaTest.md) · [`chatterjeexi`](../a-l/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-l/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-l/hoeffdingDTest.md) · [`multiscaleGraphcorr`](multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md)
<!-- END GENERATED -->

Weighted Kendall tau with hyperbolic rank weights (Vigna 2015).

## Details

- `weightedtau(x, y, opts?)` combines the weights `1 / (r + 1)` additively and averages the two symmetric rank orderings (`rank: true`); SciPy defines no closed null p-value, so the result carries `pValue: NaN`.

## Examples

### Basic Examples

```ts
weightedtau([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]).statistic; // => 1
```

## See Also

[`kendalltau`](../a-l/kendalltau.md) is the unweighted form.
