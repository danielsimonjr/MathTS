# spearmanrho

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
spearmanrho(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: SpearmanRhoOptions): AssociationTestResult
```

**See Also:** [`blomqvistBetaTest`](../a-n/blomqvistBetaTest.md) · [`chatterjeexi`](../a-n/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-n/hoeffdingDTest.md) · [`multiscaleGraphcorr`](../a-n/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`pointbiserialr`](pointbiserialr.md) · [`somersd`](somersd.md)
<!-- END GENERATED -->

Spearman rho with an asymptotic or permutation p-value.

## Details

- `spearmanrho(x, y, opts?)` returns `{ statistic, pValue }`; `method` is 'asymptotic' (default) or 'permutation' and `alternative` shapes the tail.

## Examples

### Basic Examples

```ts
spearmanrho([1, 2, 3, 4, 5], [2, 4, 5, 8, 10]); // => { statistic: 1, pValue: 1.1234123376434901e-23 }
```

## See Also

{spearmanr@correlation-measures} is the SciPy two-tailed name; {spearmanRankTest@correlation-measures} is the Wolfram name.
