# ttest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/location-scale-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/location-scale-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
ttest(x: Sample, reference?: number | Sample, options?: MatlabTTestOptions): MatlabTTestResult
```

**See Also:** [`ansaribradley`](ansaribradley.md) · [`barttest`](barttest.md) · [`ttest2`](ttest2.md)
<!-- END GENERATED -->

One-sample or paired t test.

## Details

- `ttest(x, m)` tests the mean of `x` against the number `m` (default 0); `ttest(x, y)` with a second sample of the same length tests the mean of the differences against 0. NaN values (for a pair, a NaN in either sample) are left out.
- `tail` is 'both' (default), 'left' or 'right' and `alpha` (default 0.05) is the level; the result carries `h`, `pValue`, `statistic` (the t value), `degreesOfFreedom` and `confidenceInterval`.

## Examples

### Basic Examples

```ts
ttest([1, 2, 3, 4, 5], 2).statistic; // => 1.414213562373095
ttest([1, 2, 3, 4, 5], 2).pValue; // => 0.23019964108049917
```

## See Also

[`ztest`](../../matlab-inference/k-z/ztest.md) fixes the standard deviation instead; [`ttest2`](ttest2.md) compares two samples; [`studentTTest`](../../tests-of-significance/s-t/studentTTest.md) is the SciPy form.
