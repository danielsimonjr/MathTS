# quantileTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/exact-and-count-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/exact-and-count-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
quantileTest(x: Vec | VectorMatrix, opts?: QuantileTestOptions): QuantileTestResult
```

**See Also:** [`barnardExact`](../a-l/barnardExact.md) · [`boschlooExact`](../a-l/boschlooExact.md) · [`poissonMeansTest`](poissonMeansTest.md)
<!-- END GENERATED -->

Exact nonparametric test of a population quantile, with a confidence interval.

## Details

- `quantileTest(x, opts?)` matches `scipy.stats.quantile_test`: it compares the observed counts of the sample against the hypothesized quantile `opts.q` (finite number, default `0`) at probability `opts.p` (in `(0, 1)`, default `0.5`) and computes the exact binomial p-value under `opts.alternative` (`'two-sided'` default, `'greater'`, `'less'`).
- The statistic follows the Conover/SciPy convention: `T1 = #{x_i <= q}` (type `1`, used by `'greater'` and `'two-sided'`) or `T2 = #{x_i < q}` (type `2`, used by `'less'`), and `result.statisticType` says which one ran.
- The result also exposes `confidenceInterval(confidenceLevel?, alternative?)`, the order-statistic interval of the population `p`-quantile.

## Examples

### Basic Examples

```ts
const r = quantileTest([1, 2, 3, 4, 5, 6, 7, 8], { q: 0, p: 0.5 });
[Math.round(r.statistic * 1e12) / 1e12, r.statisticType, Math.round(r.pValue * 1e12) / 1e12];
// => [0, 1, 0.0078125]
```

## See Also

[`barnardExact`](../a-l/barnardExact.md) tests 2x2 counts, and this file's exact tests are its count-data siblings.
