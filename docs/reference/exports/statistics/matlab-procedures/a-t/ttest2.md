# ttest2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/location-scale-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/location-scale-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
ttest2(x: Sample, y: Sample, options?: MatlabTTest2Options): MatlabTTestResult
```

**See Also:** [`ansaribradley`](ansaribradley.md) · [`barttest`](barttest.md) · [`ttest`](ttest.md)
<!-- END GENERATED -->

Tests for a difference in means between two independent samples.

## Details

- `ttest2(x, y, options?)` pools the variances by default; `{ vartype: 'unequal' }` runs the Welch form, which estimates each variance separately.
- `tail` and `alpha` work as in `ttest`, and NaN values are left out. The statistic uses the mean of `x` minus the mean of `y`.

## Examples

### Basic Examples

```ts
ttest2([1, 2, 3, 4, 5], [2, 3, 4, 5, 6]).statistic; // => -1
ttest2([1, 2, 3, 4, 5], [2, 3, 4, 5, 6]).pValue; // => 0.34659350708733394
```

### Options

With different group sizes and spreads, Welch’s test can give fractional degrees of freedom.

```ts
const welch = ttest2([1, 2, 3], [2, 4, 6, 8], { vartype: 'unequal' });
welch.statistic; // => -2.1213203435596424
welch.degreesOfFreedom; // => 4.075471698113207
```

## See Also

[`ttest`](ttest.md) is the one-sample form; [`studentTTest`](../../tests-of-significance/s-t/studentTTest.md) defaults to Welch; [`mmdtest`](../../matlab-two-sample/k-r/mmdtest.md) tests the full distribution instead.
