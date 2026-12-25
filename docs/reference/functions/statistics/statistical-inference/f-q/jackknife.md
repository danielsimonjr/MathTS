# jackknife

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jackknife(x: Vec | VectorMatrix, stat: (sample: number[]) => number): { estimate: number; bias: number; se: number; }
```

**See Also:** [`gTest`](gTest.md) · [`moodMedianTest`](moodMedianTest.md) · [`powerDivergence`](powerDivergence.md) · [`runsTest`](../r-w/runsTest.md) · [`signTest`](../r-w/signTest.md)
<!-- END GENERATED -->

Delete-one jackknife estimate, bias and standard error of a statistic.

## Details

- `jackknife(x, stat)` recomputes `stat` on each leave-one-out copy of `x`, then returns `{ estimate, bias, se }`: `bias = (n - 1) * (mean(theta_-i) - theta)`, `estimate = theta - bias`, and `se = sqrt((n - 1)/n * Sum (theta_-i - mean)^2)`.
- A linear statistic such as the mean gives `bias` 0; the standard error of the mean estimate from 4 points is the one a formula agrees with.
- Fewer than 2 observations throw a `RangeError`.
- `stat` receives a plain `number[]` copy of the remaining sample.

## Examples

### Basic Examples

```ts
jackknife([1, 2, 3, 4], (s) => s.reduce((a, b) => a + b, 0) / s.length); // => { estimate: 2.5, bias: 0, se: 0.6454972243679028 }
```

## See Also

[`bootstrapCI`](../../tests-of-significance/a-p/bootstrapCI.md) resamples rather than deleting; the two estimators answer the same question from different sample reuse.
