# monteCarloTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/resampling-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/resampling-methods.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
monteCarloTest(sample: ArrayLike<f64>, statistic: (x: f64[]) => f64, distOrMethod: Distribution | MonteCarloMethod, methodOrOpts?: MonteCarloMethod | MonteCarloTestOptions, maybeOpts?: MonteCarloTestOptions): MonteCarloTestResult
monteCarloTest(sample: ArrayLike<f64> | VectorMatrix, rvs: (n: number, rng: () => number) => number[], statistic: (sample: number[]) => number, opts?: MonteCarloTestOptions): MonteCarloTestResult
```

**See Also:** [`locationEquivalenceTest`](locationEquivalenceTest.md)
<!-- END GENERATED -->
