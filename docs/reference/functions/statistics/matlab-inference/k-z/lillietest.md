# lillietest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/kolmogorov-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/kolmogorov-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
lillietest(x: Sample, options?: LillietestOptions): KstestResult
```

**See Also:** [`kstest`](kstest.md)
<!-- END GENERATED -->

Lilliefors test: a Kolmogorov-Smirnov test against a family whose parameters the data estimate.

## Details

- `distribution` is 'normal' (default), 'exponential' or 'extreme value'. The null distribution has no closed form: by default the p-value and the critical value come from a simulated table (its generator is `statistics/scripts/tables/lilliefors-table.py`), so a p-value is in [0.001, 0.99] and its standard error near 0.05 is 0.0004 to 0.001.
- `replicates` simulates the null distribution for the size of the sample instead, with `seed` or `stream`; at least 4 values are needed and the values must not all be equal.

## Examples

### Basic Examples

```ts
lillietest([1, 2, 3, 4, 5, 6, 7, 8, 9, 30]).h; // => true
lillietest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).statistic; // => 0.09551932898156279
```

## See Also

[`kstest`](kstest.md) tests against a fixed law; [`jbtest`](../../matlab-procedures/a-t/jbtest.md) weighs the skewness and kurtosis; [`andersonDarlingTest`](../../tests-of-significance/a-p/andersonDarlingTest.md) weighs the tails.
