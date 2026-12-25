# dunnett

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/resampling-and-meta.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/resampling-and-meta.ts)

**Surfaces:** functions export

**Usage**

```ts
dunnett(samplesInput: NativeMatrixInput<readonly Vec[]>, controlInput: Vec | VectorMatrix, opts?: DunnettOptions): DunnettResult
```

**See Also:** [`combinePvalues`](combinePvalues.md) · [`goodnessOfFit`](../f-q/goodnessOfFit.md) · [`logRankTest`](../f-q/logRankTest.md) · [`statisticalPower`](../r-w/statisticalPower.md) · [`varianceEquivalenceTest`](../r-w/varianceEquivalenceTest.md) · [`verifyTestAssumptions`](../r-w/verifyTestAssumptions.md)
<!-- END GENERATED -->

Dunnett's multiple-comparison test of each treatment against one control.

## Details

- `dunnett(samples, control, opts?)` computes for each treatment the Dunnett `t` statistic of `mean(treatment) - mean(control)` and the family-wise adjusted p-value from the equicorrelated multivariate-t distribution (exact product-correlation Gauss-Legendre quadrature, no Monte Carlo).
- The result is `{ statistic, pValue, df, confidenceInterval }` with `df = N - (k + 1)`; `confidenceInterval(confidenceLevel?)` gives simultaneous `{ low, high }` arrays over the differences.
- Every sample needs at least two observations; `opts.alternative` (`'two-sided'` default, `'less'`, `'greater'`) shapes the adjustment.

## Examples

### Basic Examples

```ts
const r = dunnett(
  [
    [2, 3, 4],
    [5, 6, 7],
  ],
  [3, 4, 5]
);
[Math.round(r.statistic[0] * 1e12) / 1e12, r.df]; // => [-1.224744871392, 6]
```

## See Also

[`tukeyHSD`](../r-w/tukeyHSD.md) compares every pair instead of every treatment against a control.
