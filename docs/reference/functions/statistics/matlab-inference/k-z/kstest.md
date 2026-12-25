# kstest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/kolmogorov-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/kolmogorov-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
kstest(x: Sample, options?: KstestOptions): KstestResult
```

**See Also:** [`lillietest`](lillietest.md)
<!-- END GENERATED -->

One-sample Kolmogorov-Smirnov test with exact p-values.

## Details

- `kstest(x, options)` compares the sample with a hypothesized law: `cdf` takes a distribution object, a function or a cumulative table; without it the standard normal is used.
- `tail` is 'unequal' (default), 'larger' or 'smaller'; `alpha` (default 0.05) sets the level. The p-value and the critical value are exact for every sample size and the chosen tail.

## Examples

### Basic Examples

```ts
kstest([-1, 0, 1]).statistic; // => 0.17467807940187619
kstest([1, 2, 3, 4, 5]).pValue; // => 0.00020104917170277222
```

## See Also

[`lillietest`](lillietest.md) estimates the parameters first; [`rjtest`](../../matlab-two-sample/k-r/rjtest.md) correlates with normal scores; [`kolmogorovSmirnovTest`](../../tests-of-significance/a-p/kolmogorovSmirnovTest.md) is the SciPy form.
