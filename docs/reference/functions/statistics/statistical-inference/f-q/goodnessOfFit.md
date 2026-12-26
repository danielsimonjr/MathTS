# goodnessOfFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
goodnessOfFit(dist: GoodnessOfFitDistName | GoodnessOfFitCustomDist, dataInput: Vec | VectorMatrix, opts?: GoodnessOfFitOptions): GoodnessOfFitResult
```

**See Also:** [`combinePvalues`](../a-e/combinePvalues.md) · [`dunnett`](../a-e/dunnett.md) · [`logRankTest`](logRankTest.md) · [`statisticalPower`](../r-w/statisticalPower.md) · [`varianceEquivalenceTest`](../r-w/varianceEquivalenceTest.md) · [`verifyTestAssumptions`](../r-w/verifyTestAssumptions.md)
<!-- END GENERATED -->

General goodness-of-fit test with a named or custom distribution.

## Details

- `goodnessOfFit(dist, data, opts?)` tests the sample `data` against a named distribution (`'norm'`, `'expon'`, `'uniform'`, `'logistic'`, `'laplace'`) or a custom `{ cdf, sample, fit? }` object.
- `opts.statistic` is `'ad'` (Anderson-Darling, default), `'ks'`, `'cvm'` or `'filliben'`; the null p-value comes from Monte Carlo resampling with `opts.resamples` replicates (default `999`) under `opts.seed`.
- The parameters are re-fitted from the data unless `opts.knownParams` freezes them (this matches `scipy.stats.goodness_of_fit`).

## Examples

### Basic Examples

Fix the seed to reproduce the Monte Carlo p-value. Different simulations can give different p-values for the same observed statistic.

```ts
const r = goodnessOfFit('norm', [1.1, 0.9, 1.0, 1.2, 0.8], { seed: 42 });
r.statistic; // => 0.1795814079646325
r.pValue; // => 0.973
```

## See Also

[`cramerVonMises`](../a-e/cramerVonMises.md) is the single-statistic relative of this unified entry point.
