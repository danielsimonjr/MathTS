# gTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gTest(observed: Vec | VectorMatrix, expected?: Vec | VectorMatrix): { statistic: number; pValue: number; }
```

**See Also:** [`jackknife`](jackknife.md) · [`moodMedianTest`](moodMedianTest.md) · [`powerDivergence`](powerDivergence.md) · [`runsTest`](../r-w/runsTest.md) · [`signTest`](../r-w/signTest.md)
<!-- END GENERATED -->

Log-likelihood ratio G-test: the lambda = 0 point of the power-divergence family.

## Details

- `gTest(observed, expected?)` returns `{ statistic, pValue }` with `G = 2 * Sum o_i * log(o_i / e_i)` and the p-value from the upper chi-square tail at `dof = length - 1`.
- An omitted `expected` uses the uniform counts `total / n`, so `gTest([10, 20, 30])` tests a uniform law.
- A zero observed count contributes nothing at `lambda = 0`, matching the likelihood ratio limit.
- `powerDivergence(observed, expected, 0)` computes the same object.

## Examples

### Basic Examples

```ts
gTest([9, 8, 2, 1], [5, 5, 5, 5]); // => { statistic: 11.216179283805092, pValue: 0.010612544244367663 }
gTest([10, 20, 30]); // => { statistic: 10.464962875290956, pValue: 0.0053402573320668854 }
```

## See Also

[`powerDivergence`](powerDivergence.md) carries the whole Cressie-Read family; [`chi2Contingency`](../a-e/chi2Contingency.md) is the Pearson point of the family.
