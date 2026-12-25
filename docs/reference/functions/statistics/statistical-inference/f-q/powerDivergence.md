# powerDivergence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
powerDivergence(observed: Vec | VectorMatrix, expected?: Vec | VectorMatrix, lambda?: number): { statistic: number; pValue: number; }
```

**See Also:** [`gTest`](gTest.md) · [`jackknife`](jackknife.md) · [`moodMedianTest`](moodMedianTest.md) · [`runsTest`](../r-w/runsTest.md) · [`signTest`](../r-w/signTest.md)
<!-- END GENERATED -->

Cressie-Read power divergence statistic with its chi-square p-value.

## Details

- `powerDivergence(observed, expected?, lambda)` returns `{ statistic, pValue }` with the statistic `2/(lambda*(lambda+1)) * Sum o_i * ((o_i/e_i)^lambda - 1)` and the p-value from the upper chi-square tail at `dof = length - 1`.
- `lambda = 1` (default) gives the Pearson chi-square, `lambda = 0` the likelihood ratio `G`, and `-1` is rejected as singular with a `RangeError`.
- An omitted `expected` uses the uniform counts `total / n`.
- A zero observed count contributes 0 at `lambda = 0`.

## Options

- `lambda = 1` - Pearson chi-square (default).
- `lambda = 0` - likelihood ratio G; call [`gTest`](gTest.md) for the same computation.

## Examples

### Basic Examples

```ts
powerDivergence([10, 20, 30]); // => { statistic: 10, pValue: 0.006737946999085475 }
powerDivergence([9, 8, 2, 1], [5, 5, 5, 5], 0); // => { statistic: 11.216179283805092, pValue: 0.010612544244367663 }
```

## See Also

[`gTest`](gTest.md) pins the `lambda = 0` point under its SciPy name; [`chi2Contingency`](../a-e/chi2Contingency.md) covers the two-way table.
