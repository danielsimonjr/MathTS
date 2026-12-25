# chatterjeexi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
chatterjeexi(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: ChatterjeeXiOptions): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](blomqvistBetaTest.md) · [`goodmanKruskalGammaTest`](goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](hoeffdingDTest.md) · [`multiscaleGraphcorr`](../m-w/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](../m-w/pearsonCorrelationTest.md) · [`pointbiserialr`](../m-w/pointbiserialr.md) · [`somersd`](../m-w/somersd.md) · [`spearmanRankTest`](../m-w/spearmanRankTest.md)
<!-- END GENERATED -->

Chatterjee's xi rank correlation and its test of independence.

## Details

- `chatterjeexi(x, y, opts?)` scores the fully-tied-pairs form of the coefficient (Chatterjee 2021); `method` is 'asymptotic' (default) or 'permutation', and `yContinuous` switches the null distribution for a continuous `y`.

## Examples

### Basic Examples

```ts
chatterjeexi([1, 2, 3, 4, 5, 6, 7, 8], [1, 2, 4, 5, 7, 8, 9, 10]); // => { statistic: 0.6666666666666667, pValue: 0.001986300668955988 }
```

## See Also

[`spearmanrho`](../m-w/spearmanrho.md) is the monotone alternative; [`somersd`](../m-w/somersd.md) measures one direction.
