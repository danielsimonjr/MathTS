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

Monte Carlo hypothesis test against simulated null samples (the SciPy name).

## Details

- `monteCarloTest(sample, statistic, distOrMethod, opts?)` draws the null samples from a `Distribution` or a `MonteCarloMethod` and counts the draws whose statistic is at least as extreme; `alternative` is 'two-sided', 'less' or 'greater'.

## Examples

### Basic Examples

```ts
monteCarloTest([1, 2, 3, 4], (x) => x[0] * x[1] - 4, normalDist(0, 1)).statistic; // => -2
```

## See Also

[`montecarlo`](../../experimental-design/f-q/montecarlo.md) propagates draws; [`permutationTest`](../../tests-of-significance/a-p/permutationTest.md) permutes instead.
