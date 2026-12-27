# jbtest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/goodness-of-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/goodness-of-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
jbtest(x: Sample, options?: JbtestOptions): JbtestResult
```

**See Also:** [`chi2gof`](chi2gof.md)
<!-- END GENERATED -->

Jarque-Bera test of normality with small-sample critical values.

## Details

- `jbtest(x, options)` reads the p-value from a table of simulated critical values (sizes 4 to 2,000, levels 0.001 to 0.99; its generator is `statistics/scripts/tables/jarque-bera-table.py`), interpolated in the size and in the log of the level; above 2,000 the chi-square limit takes over, and a p-value under 0.001 is returned as 0.001.
- `mctol` simulates the p-value to that tolerance instead; `alpha` (default 0.05) sets the level; at least 4 values are needed.

## Examples

### Basic Examples

```ts
jbtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // => true
jbtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).statistic; // => 13.760680136967308
jbtest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).pValue; // => 0.5638442315307569
```

## See Also

[`lillietest`](../../matlab-inference/k-z/lillietest.md) tests the same null against a simulated table; [`rjtest`](../../matlab-two-sample/k-r/rjtest.md) correlates with the scores; [`kurtosistest`](../../tests-of-significance/a-p/kurtosistest.md) splits the statistic.
