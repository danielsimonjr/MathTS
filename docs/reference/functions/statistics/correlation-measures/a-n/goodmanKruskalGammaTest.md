# goodmanKruskalGammaTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
goodmanKruskalGammaTest(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: OrdinalAssociationOptions): GoodmanKruskalGammaResult
```

**See Also:** [`blomqvistBetaTest`](blomqvistBetaTest.md) · [`chatterjeexi`](chatterjeexi.md) · [`hoeffdingDTest`](hoeffdingDTest.md) · [`multiscaleGraphcorr`](multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](../p-x/pearsonCorrelationTest.md) · [`pointbiserialr`](../p-x/pointbiserialr.md) · [`somersd`](../p-x/somersd.md) · [`spearmanRankTest`](../p-x/spearmanRankTest.md)
<!-- END GENERATED -->

Goodman-Kruskal gamma `(C - D) / (C + D)` with its asymptotic test.

## Details

- `goodmanKruskalGammaTest(x, y, opts?)` builds the contingency table, counts the concordant and discordant pairs, and returns `{ statistic, pValue, zStatistic }`; `alternative` shapes the tail.

## Examples

### Basic Examples

```ts
goodmanKruskalGammaTest([1, 2, 3, 4, 5], [2, 4, 1, 5, 3]); // => { statistic: 0.2, pValue: 0.361310428526179, zStatistic: 0.9128709291752769 }
```

## See Also

[`GoodmanKruskalGamma`](GoodmanKruskalGamma.md) is the coefficient alone; [`somersd`](../p-x/somersd.md) is asymmetric.
